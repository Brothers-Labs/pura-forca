-- Corrige a disponibilidade agregada ao registrar pedidos WhatsApp.
-- Linhas repetidas e variante padrão + explícita compartilham o mesmo estoque.
-- Mantém preços, cupom, identificação, contexto e idempotência do RPC existente.
-- O reenvio valida novamente a disponibilidade e usa o telefone atual do canal;
-- os demais dados históricos do pedido continuam preservados.

CREATE OR REPLACE FUNCTION private.whatsapp_order_for_send(p_order_id uuid) RETURNS jsonb
  LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $$
DECLARE
    v_phone_number text;
    v_result jsonb;
BEGIN
    SELECT channel.phone_number INTO v_phone_number
      FROM public.whatsapp_orders orders
      JOIN public.whatsapp_channels channel ON channel.id = orders.channel_id
     WHERE orders.id = p_order_id AND channel.active
     FOR SHARE OF channel;
    IF v_phone_number IS NULL THEN
        PERFORM private.raise_domain_error('VALIDATION_FAILED', 'A compra pelo WhatsApp está indisponível.');
    END IF;
    PERFORM 1 FROM public.store_settings
     WHERE key = 'whatsapp_order' AND (value ->> 'enabled')::boolean IS TRUE
     FOR SHARE;
    IF NOT FOUND THEN
        PERFORM private.raise_domain_error('VALIDATION_FAILED', 'A compra pelo WhatsApp está indisponível.');
    END IF;

    v_result := private.whatsapp_order_json(p_order_id);
    IF jsonb_typeof(v_result -> 'message_context') IS DISTINCT FROM 'object' THEN
        PERFORM private.raise_domain_error('INVALID_RESPONSE', 'A configuração da loja está incompleta. Tente novamente mais tarde.');
    END IF;
    -- O telefone antigo permanece no histórico. Somente a resposta de envio recebe
    -- o destino atual confirmado no banco, sem alterar preços, texto ou cliente.
    RETURN jsonb_set(v_result, '{message_context,phone_number}', to_jsonb(v_phone_number), false);
END;
$$;
ALTER FUNCTION private.whatsapp_order_for_send(uuid) OWNER TO postgres;
REVOKE ALL ON FUNCTION private.whatsapp_order_for_send(uuid) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION "public"."create_whatsapp_order"(
    "p_idempotency_key" "text",
    "p_channel_id" "uuid",
    "p_customer" "jsonb",
    "p_items" "jsonb",
    "p_coupon_code" "text" DEFAULT NULL
) RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
DECLARE
    v_existing_id uuid;
    v_order_id uuid;
    v_customer_id uuid := auth.uid();
    v_item jsonb;
    v_position integer := 0;
    v_product public.products;
    v_variant public.product_variants;
    v_available integer;
    v_quantity integer;
    v_stock_line record;
    v_subtotal bigint := 0;
    v_eligible_subtotal bigint := 0;
    v_discount bigint := 0;
    v_coupon public.coupons;
    v_coupon_code text := nullif(upper(btrim(p_coupon_code)), '');
    v_lines jsonb := '[]'::jsonb;
    v_customer_name text;
    v_customer_email text;
    v_customer_phone text;
    v_customer_cpf text;
BEGIN
    IF p_idempotency_key IS NULL OR char_length(p_idempotency_key) NOT BETWEEN 8 AND 200 THEN
        PERFORM private.raise_domain_error('VALIDATION_FAILED', 'Não foi possível registrar o pedido. Tente novamente.');
    END IF;

    -- A retry of the same request returns the order already registered.
    SELECT id INTO v_existing_id FROM public.whatsapp_orders WHERE idempotency_key = p_idempotency_key;
    IF v_existing_id IS NOT NULL THEN
        RETURN private.whatsapp_order_for_send(v_existing_id);
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM public.store_settings
         WHERE key = 'whatsapp_order' AND (value ->> 'enabled')::boolean IS TRUE
    ) OR NOT EXISTS (
        SELECT 1 FROM public.whatsapp_channels WHERE id = p_channel_id AND active
    ) THEN
        PERFORM private.raise_domain_error('VALIDATION_FAILED', 'A compra pelo WhatsApp está indisponível.');
    END IF;

    IF jsonb_typeof(p_items) IS DISTINCT FROM 'array' OR jsonb_array_length(p_items) = 0 THEN
        PERFORM private.raise_domain_error('VALIDATION_FAILED', 'O carrinho está vazio.');
    END IF;
    IF jsonb_array_length(p_items) > 50 THEN
        PERFORM private.raise_domain_error('VALIDATION_FAILED', 'O pedido tem itens demais.');
    END IF;

    -- Accept an omitted/empty identification object, but do not coerce structured or numeric data.
    IF (p_customer IS NOT NULL AND jsonb_typeof(p_customer) NOT IN ('object', 'null'))
       OR EXISTS (
           SELECT 1 FROM unnest(ARRAY['name', 'email', 'phone', 'cpf']) AS fields(field_name)
            WHERE jsonb_typeof(p_customer -> field_name) NOT IN ('string', 'null')
       ) THEN
        PERFORM private.raise_domain_error('VALIDATION_FAILED', 'Confira os dados informados.');
    END IF;

    v_customer_name := nullif(btrim(p_customer ->> 'name'), '');
    v_customer_email := nullif(lower(btrim(p_customer ->> 'email')), '');
    v_customer_phone := nullif(regexp_replace(coalesce(p_customer ->> 'phone', ''), '\D', '', 'g'), '');
    v_customer_cpf := nullif(regexp_replace(coalesce(p_customer ->> 'cpf', ''), '\D', '', 'g'), '');
    IF (v_customer_name IS NOT NULL AND char_length(v_customer_name) NOT BETWEEN 3 AND 120)
       OR (v_customer_email IS NOT NULL AND (
           char_length(v_customer_email) > 254
           OR v_customer_email !~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'
       ))
       OR (nullif(btrim(p_customer ->> 'phone'), '') IS NOT NULL AND (
           v_customer_phone IS NULL OR v_customer_phone !~ '^[0-9]{10,11}$'
       ))
       OR (nullif(btrim(p_customer ->> 'cpf'), '') IS NOT NULL AND (
           v_customer_cpf IS NULL OR v_customer_cpf !~ '^[0-9]{11}$'
       )) THEN
        PERFORM private.raise_domain_error('VALIDATION_FAILED', 'Confira os dados informados.');
    END IF;
    IF v_coupon_code IS NOT NULL THEN
        SELECT * INTO v_coupon FROM public.coupons WHERE code = v_coupon_code;
        IF v_coupon.id IS NULL THEN
            PERFORM private.raise_domain_error('COUPON_INVALID', 'Cupom não encontrado. Confira o código digitado.');
        END IF;
    END IF;

    -- Everything is priced and validated before anything is written, so a rejected request does
    -- not consume an order number.
    FOR v_item IN SELECT * FROM jsonb_array_elements(p_items) LOOP
        v_position := v_position + 1;
        v_quantity := (v_item ->> 'quantity')::integer;
        IF v_quantity IS NULL OR v_quantity < 1 OR v_quantity > 999 THEN
            PERFORM private.raise_domain_error('VALIDATION_FAILED', 'Quantidade inválida.');
        END IF;

        SELECT * INTO v_product FROM public.products
         WHERE id = (v_item ->> 'productId')::uuid AND active;
        IF v_product.id IS NULL THEN
            PERFORM private.raise_domain_error('PRODUCT_UNAVAILABLE', 'Produto indisponível no momento.');
        END IF;

        -- Without a picked variant the default one backs the item, as in the storefront.
        IF v_item ->> 'variantId' IS NULL THEN
            SELECT * INTO v_variant FROM public.product_variants
             WHERE product_id = v_product.id AND active
             ORDER BY price_cents, id
             LIMIT 1;
        ELSE
            SELECT * INTO v_variant FROM public.product_variants
             WHERE id = (v_item ->> 'variantId')::uuid AND product_id = v_product.id AND active;
        END IF;
        IF v_variant.id IS NULL THEN
            PERFORM private.raise_domain_error('PRODUCT_UNAVAILABLE', 'Produto indisponível no momento.');
        END IF;

        SELECT greatest(0, on_hand - reserved) INTO v_available FROM public.inventory WHERE variant_id = v_variant.id;
        IF coalesce(v_available, 0) < v_quantity THEN
            PERFORM private.raise_domain_error(
                'INSUFFICIENT_STOCK',
                format('Estoque insuficiente para %s. Disponível: %s.', v_product.name, coalesce(v_available, 0))
            );
        END IF;

        v_lines := v_lines || jsonb_build_object(
            'position', v_position,
            'product_id', v_product.id,
            'variant_id', v_item -> 'variantId',
            'stock_variant_id', v_variant.id,
            'sku', v_variant.sku,
            'product_name', v_product.name,
            'variant_name', CASE WHEN v_item ->> 'variantId' IS NULL THEN NULL ELSE v_variant.name END,
            'unit_price_cents', v_variant.price_cents,
            'quantity', v_quantity,
            'total_cents', v_variant.price_cents * v_quantity
        );

        v_subtotal := v_subtotal + v_variant.price_cents * v_quantity;
        IF v_coupon.id IS NOT NULL AND (
            (NOT EXISTS (SELECT 1 FROM public.coupon_products WHERE coupon_id = v_coupon.id)
               OR EXISTS (SELECT 1 FROM public.coupon_products WHERE coupon_id = v_coupon.id AND product_id = v_product.id))
            AND (NOT EXISTS (SELECT 1 FROM public.coupon_categories WHERE coupon_id = v_coupon.id)
               OR EXISTS (SELECT 1 FROM public.coupon_categories WHERE coupon_id = v_coupon.id AND category_id = v_product.category_id))
            AND (NOT EXISTS (SELECT 1 FROM public.coupon_brands WHERE coupon_id = v_coupon.id)
               OR EXISTS (SELECT 1 FROM public.coupon_brands WHERE coupon_id = v_coupon.id AND brand_id = v_product.brand_id))
        ) THEN
            v_eligible_subtotal := v_eligible_subtotal + v_variant.price_cents * v_quantity;
        END IF;
    END LOOP;

    -- Agrupa pela variante real de estoque, pois null (padrão) e UUID explícito podem
    -- apontar para a mesma variante. A validação ocorre antes de qualquer INSERT/nextval.
    FOR v_stock_line IN
        SELECT line.stock_variant_id,
               min(line.product_name) AS product_name,
               sum(line.quantity) AS quantity,
               greatest(0, coalesce(inv.on_hand, 0) - coalesce(inv.reserved, 0)) AS available
          FROM jsonb_to_recordset(v_lines) AS line(
              stock_variant_id uuid, product_name text, quantity integer
          )
          LEFT JOIN public.inventory inv ON inv.variant_id = line.stock_variant_id
         GROUP BY line.stock_variant_id, inv.on_hand, inv.reserved
    LOOP
        IF v_stock_line.quantity > v_stock_line.available THEN
            PERFORM private.raise_domain_error(
                'INSUFFICIENT_STOCK',
                format('Estoque insuficiente para %s. Disponível: %s.', v_stock_line.product_name, v_stock_line.available)
            );
        END IF;
    END LOOP;

    IF v_coupon.id IS NOT NULL THEN
        v_discount := private.whatsapp_coupon_discount(v_coupon, v_customer_id, v_subtotal, v_eligible_subtotal);
    END IF;

    INSERT INTO public.whatsapp_orders (
        channel_id, customer_id, customer_name, customer_email, customer_phone, customer_cpf,
        coupon_id, coupon_code, subtotal_cents, discount_cents, estimated_total_cents, idempotency_key
    ) VALUES (
        p_channel_id,
        v_customer_id,
        v_customer_name,
        v_customer_email,
        v_customer_phone,
        v_customer_cpf,
        v_coupon.id,
        CASE WHEN v_coupon.id IS NULL THEN NULL ELSE v_coupon.code END,
        v_subtotal,
        v_discount,
        v_subtotal - v_discount,
        p_idempotency_key
    )
    RETURNING id INTO v_order_id;

    INSERT INTO public.whatsapp_order_items (
        whatsapp_order_id, position, product_id, variant_id, stock_variant_id, sku,
        product_name, variant_name, unit_price_cents, quantity, total_cents
    )
    SELECT v_order_id, line.position, line.product_id, line.variant_id, line.stock_variant_id, line.sku,
           line.product_name, line.variant_name, line.unit_price_cents, line.quantity, line.total_cents
      FROM jsonb_to_recordset(v_lines) AS line(
          position integer, product_id uuid, variant_id uuid, stock_variant_id uuid, sku text,
          product_name text, variant_name text, unit_price_cents bigint, quantity integer, total_cents bigint
      );
    RETURN private.whatsapp_order_for_send(v_order_id);
EXCEPTION
    -- Two concurrent retries with the same key: the loser returns the winner's order.
    WHEN unique_violation THEN
        SELECT id INTO v_existing_id FROM public.whatsapp_orders WHERE idempotency_key = p_idempotency_key;
        IF v_existing_id IS NULL THEN
            RAISE;
        END IF;
        RETURN private.whatsapp_order_for_send(v_existing_id);
    -- Malformed ids or customer data that the table constraints reject.
    WHEN check_violation OR not_null_violation OR invalid_text_representation THEN
        PERFORM private.raise_domain_error('VALIDATION_FAILED', 'Confira os dados informados.');
END;
$$;
