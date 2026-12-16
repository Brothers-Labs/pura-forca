-- Orders sent through WhatsApp and the sales channel of coupons.
-- Status: PROPOSED. Not applied to the remote project; requires review and explicit authorization
-- before `supabase db push`. Depends on 20261130000000_whatsapp_order_channels.sql.
--
-- The storefront never writes these tables directly: `create_whatsapp_order` re-prices the items
-- from the catalog and re-validates the coupon for the WhatsApp channel, so a tampered client cannot
-- change what the sales team receives. Admins read the tables through RLS and change the status
-- through `update_whatsapp_order_status`, which deducts stock once when an order is converted.

-- 1. Sales channel of coupons --------------------------------------------------------------------

ALTER TABLE "public"."coupons"
  ADD COLUMN IF NOT EXISTS "sales_channel" "text" DEFAULT 'all'::"text" NOT NULL
  CONSTRAINT "coupons_sales_channel_check"
  CHECK (("sales_channel" = ANY (ARRAY['all'::"text", 'site'::"text", 'whatsapp'::"text"])));

COMMENT ON COLUMN "public"."coupons"."sales_channel" IS 'Where the coupon is accepted: all, site (checkout) or whatsapp.';

-- 2. Tables --------------------------------------------------------------------------------------

CREATE SEQUENCE IF NOT EXISTS "public"."whatsapp_order_number_seq" START WITH 1001;

CREATE TABLE IF NOT EXISTS "public"."whatsapp_orders" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "order_number" bigint DEFAULT "nextval"('"public"."whatsapp_order_number_seq"'::"regclass") NOT NULL,
    "channel_id" "uuid" NOT NULL,
    "customer_id" "uuid",
    "customer_name" "text" NOT NULL,
    "customer_email" "text" NOT NULL,
    "customer_phone" "text" NOT NULL,
    "customer_cpf" "text" NOT NULL,
    "coupon_id" "uuid",
    "coupon_code" "text",
    "subtotal_cents" bigint NOT NULL,
    "discount_cents" bigint DEFAULT 0 NOT NULL,
    "estimated_total_cents" bigint NOT NULL,
    "status" "text" DEFAULT 'awaiting_contact'::"text" NOT NULL,
    "idempotency_key" "text" NOT NULL,
    "converted_at" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "whatsapp_orders_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "whatsapp_orders_order_number_key" UNIQUE ("order_number"),
    CONSTRAINT "whatsapp_orders_idempotency_key_key" UNIQUE ("idempotency_key"),
    CONSTRAINT "whatsapp_orders_channel_id_fkey" FOREIGN KEY ("channel_id") REFERENCES "public"."whatsapp_channels"("id"),
    CONSTRAINT "whatsapp_orders_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "public"."profiles"("id") ON DELETE SET NULL,
    CONSTRAINT "whatsapp_orders_coupon_id_fkey" FOREIGN KEY ("coupon_id") REFERENCES "public"."coupons"("id"),
    CONSTRAINT "whatsapp_orders_customer_name_check" CHECK (("char_length"("btrim"("customer_name")) BETWEEN 3 AND 120)),
    CONSTRAINT "whatsapp_orders_customer_email_check" CHECK ((("char_length"("customer_email") <= 254) AND ("customer_email" ~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'))),
    CONSTRAINT "whatsapp_orders_customer_phone_check" CHECK (("customer_phone" ~ '^[0-9]{10,11}$')),
    CONSTRAINT "whatsapp_orders_customer_cpf_check" CHECK (("customer_cpf" ~ '^[0-9]{11}$')),
    CONSTRAINT "whatsapp_orders_coupon_check" CHECK ((("coupon_id" IS NULL) = ("coupon_code" IS NULL))),
    CONSTRAINT "whatsapp_orders_subtotal_cents_check" CHECK (("subtotal_cents" >= 0)),
    CONSTRAINT "whatsapp_orders_discount_cents_check" CHECK ((("discount_cents" >= 0) AND ("discount_cents" <= "subtotal_cents"))),
    CONSTRAINT "whatsapp_orders_total_check" CHECK (("estimated_total_cents" = ("subtotal_cents" - "discount_cents"))),
    CONSTRAINT "whatsapp_orders_status_check" CHECK (("status" = ANY (ARRAY['awaiting_contact'::"text", 'in_negotiation'::"text", 'converted'::"text", 'lost'::"text", 'expired'::"text"]))),
    CONSTRAINT "whatsapp_orders_converted_at_check" CHECK ((("status" = 'converted'::"text") = ("converted_at" IS NOT NULL))),
    CONSTRAINT "whatsapp_orders_idempotency_key_check" CHECK (("char_length"("idempotency_key") BETWEEN 8 AND 200))
);

ALTER TABLE "public"."whatsapp_orders" OWNER TO "postgres";
ALTER SEQUENCE "public"."whatsapp_order_number_seq" OWNED BY "public"."whatsapp_orders"."order_number";

COMMENT ON TABLE "public"."whatsapp_orders" IS 'Orders sent through WhatsApp: sales leads followed up by the team until converted, lost or expired.';

CREATE TABLE IF NOT EXISTS "public"."whatsapp_order_items" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "whatsapp_order_id" "uuid" NOT NULL,
    "position" integer NOT NULL,
    "product_id" "uuid" NOT NULL,
    -- The variant the customer picked; null when the product has a single variant.
    "variant_id" "uuid",
    -- The variant whose stock backs the item (the default one when none was picked).
    "stock_variant_id" "uuid" NOT NULL,
    "sku" "text" NOT NULL,
    "product_name" "text" NOT NULL,
    "variant_name" "text",
    "unit_price_cents" bigint NOT NULL,
    "quantity" integer NOT NULL,
    "total_cents" bigint NOT NULL,
    CONSTRAINT "whatsapp_order_items_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "whatsapp_order_items_order_position_key" UNIQUE ("whatsapp_order_id", "position"),
    CONSTRAINT "whatsapp_order_items_whatsapp_order_id_fkey" FOREIGN KEY ("whatsapp_order_id") REFERENCES "public"."whatsapp_orders"("id") ON DELETE CASCADE,
    CONSTRAINT "whatsapp_order_items_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id"),
    CONSTRAINT "whatsapp_order_items_variant_id_fkey" FOREIGN KEY ("variant_id") REFERENCES "public"."product_variants"("id"),
    CONSTRAINT "whatsapp_order_items_stock_variant_id_fkey" FOREIGN KEY ("stock_variant_id") REFERENCES "public"."product_variants"("id"),
    CONSTRAINT "whatsapp_order_items_position_check" CHECK (("position" >= 1)),
    CONSTRAINT "whatsapp_order_items_unit_price_cents_check" CHECK (("unit_price_cents" >= 0)),
    CONSTRAINT "whatsapp_order_items_quantity_check" CHECK (("quantity" > 0)),
    CONSTRAINT "whatsapp_order_items_total_check" CHECK (("total_cents" = ("unit_price_cents" * "quantity")))
);

ALTER TABLE "public"."whatsapp_order_items" OWNER TO "postgres";

CREATE INDEX "idx_whatsapp_orders_status_updated_at" ON "public"."whatsapp_orders" USING "btree" ("status", "updated_at");
CREATE INDEX "idx_whatsapp_orders_created_at" ON "public"."whatsapp_orders" USING "btree" ("created_at" DESC);
CREATE INDEX "idx_whatsapp_order_items_order" ON "public"."whatsapp_order_items" USING "btree" ("whatsapp_order_id");

CREATE OR REPLACE TRIGGER "pura_forca_touch_updated_at"
  BEFORE UPDATE ON "public"."whatsapp_orders"
  FOR EACH ROW EXECUTE FUNCTION "private"."touch_updated_at"();

-- 3. Access --------------------------------------------------------------------------------------
-- Customer data (name, e-mail, phone, CPF) is visible to admins only. Writes go through the
-- SECURITY DEFINER functions below, so authenticated users get no direct write grant.

ALTER TABLE "public"."whatsapp_orders" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."whatsapp_order_items" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "admin_read" ON "public"."whatsapp_orders"
  FOR SELECT TO "authenticated"
  USING ("private"."is_admin"());

CREATE POLICY "admin_read" ON "public"."whatsapp_order_items"
  FOR SELECT TO "authenticated"
  USING ("private"."is_admin"());

REVOKE ALL ON TABLE "public"."whatsapp_orders", "public"."whatsapp_order_items" FROM "anon", "authenticated";
GRANT SELECT ON TABLE "public"."whatsapp_orders", "public"."whatsapp_order_items" TO "authenticated";
GRANT ALL ON TABLE "public"."whatsapp_orders", "public"."whatsapp_order_items" TO "service_role";
REVOKE ALL ON SEQUENCE "public"."whatsapp_order_number_seq" FROM "anon", "authenticated";

-- 4. Helpers -------------------------------------------------------------------------------------

-- Domain errors reach the app as SQLSTATE P0001 with the app error code as message and the
-- customer-facing text as detail (see src/infrastructure/supabase/supabase-errors.ts).
CREATE OR REPLACE FUNCTION "private"."raise_domain_error"("p_code" "text", "p_detail" "text") RETURNS "void"
    LANGUAGE "plpgsql"
    SET "search_path" TO ''
    AS $$
BEGIN
    RAISE EXCEPTION USING ERRCODE = 'P0001', MESSAGE = p_code, DETAIL = p_detail;
END;
$$;

-- The order in the shape the app maps (see whatsapp-order.mapper.ts).
CREATE OR REPLACE FUNCTION "private"."whatsapp_order_json"("p_order_id" "uuid") RETURNS "jsonb"
    LANGUAGE "sql" STABLE
    SET "search_path" TO ''
    AS $$
    SELECT "to_jsonb"(o) || "jsonb_build_object"(
        'whatsapp_order_items',
        COALESCE(
            (SELECT "jsonb_agg"("to_jsonb"(i) ORDER BY i.position)
               FROM public.whatsapp_order_items i
              WHERE i.whatsapp_order_id = o.id),
            '[]'::jsonb
        )
    )
    FROM public.whatsapp_orders o
    WHERE o.id = p_order_id;
$$;

-- Mirrors validateCoupon (src/features/coupons/utils/coupon-validation.ts) for the WhatsApp
-- channel. The database has no "combinable with promotions" flag, so items on sale stay eligible.
-- Returns the discount in cents or raises COUPON_INVALID with the customer-facing reason.
CREATE OR REPLACE FUNCTION "private"."whatsapp_coupon_discount"(
    "p_coupon" "public"."coupons",
    "p_customer_id" "uuid",
    "p_subtotal_cents" bigint,
    "p_eligible_subtotal_cents" bigint
) RETURNS bigint
    LANGUAGE "plpgsql" STABLE
    SET "search_path" TO ''
    AS $$
DECLARE
    v_usage_count integer;
    v_customer_usage_count integer;
    v_customer_order_count integer;
    v_discount bigint;
BEGIN
    IF NOT p_coupon.active THEN
        PERFORM private.raise_domain_error('COUPON_INVALID', 'Este cupom não está mais ativo.');
    END IF;
    IF p_coupon.sales_channel = 'site' THEN
        PERFORM private.raise_domain_error('COUPON_INVALID', 'Este cupom é válido somente para compras pelo site.');
    END IF;
    IF p_coupon.starts_at IS NOT NULL AND now() < p_coupon.starts_at THEN
        PERFORM private.raise_domain_error('COUPON_INVALID', 'Este cupom ainda não está válido.');
    END IF;
    IF p_coupon.expires_at IS NOT NULL AND now() > p_coupon.expires_at THEN
        PERFORM private.raise_domain_error('COUPON_INVALID', 'Este cupom expirou.');
    END IF;

    SELECT count(*) INTO v_usage_count
      FROM public.coupon_usages
     WHERE coupon_id = p_coupon.id AND status <> 'reversed';
    IF p_coupon.usage_limit IS NOT NULL AND v_usage_count >= p_coupon.usage_limit THEN
        PERFORM private.raise_domain_error('COUPON_INVALID', 'Este cupom atingiu o limite de utilizações.');
    END IF;

    IF p_customer_id IS NOT NULL THEN
        SELECT count(*) INTO v_customer_usage_count
          FROM public.coupon_usages
         WHERE coupon_id = p_coupon.id AND customer_id = p_customer_id AND status <> 'reversed';
        IF p_coupon.usage_limit_per_customer IS NOT NULL
           AND v_customer_usage_count >= p_coupon.usage_limit_per_customer THEN
            PERFORM private.raise_domain_error('COUPON_INVALID', 'Você já utilizou este cupom o número máximo de vezes.');
        END IF;
    END IF;

    IF p_coupon.first_purchase_only THEN
        SELECT count(*) INTO v_customer_order_count
          FROM public.orders
         WHERE customer_id = p_customer_id AND status NOT IN ('cancelled', 'refunded');
        IF v_customer_order_count > 0 THEN
            PERFORM private.raise_domain_error('COUPON_INVALID', 'Este cupom é válido somente para a primeira compra.');
        END IF;
    END IF;

    IF p_subtotal_cents < p_coupon.minimum_order_cents THEN
        PERFORM private.raise_domain_error('COUPON_INVALID', 'O pedido não atingiu o valor mínimo do cupom.');
    END IF;
    IF p_eligible_subtotal_cents = 0 THEN
        PERFORM private.raise_domain_error('COUPON_INVALID', 'Nenhum produto do carrinho é elegível para este cupom.');
    END IF;

    v_discount := CASE p_coupon.discount_type
        WHEN 'percentage' THEN round(p_eligible_subtotal_cents * p_coupon.discount_percentage / 100)::bigint
        WHEN 'fixed' THEN p_coupon.discount_cents
        ELSE 0
    END;
    IF p_coupon.maximum_discount_cents IS NOT NULL THEN
        v_discount := least(v_discount, p_coupon.maximum_discount_cents);
    END IF;
    RETURN least(v_discount, p_eligible_subtotal_cents);
END;
$$;

-- 5. Storefront: register an order ---------------------------------------------------------------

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
        RETURN private.whatsapp_order_json(v_existing_id);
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

    v_customer_name := btrim(p_customer ->> 'name');
    v_customer_email := lower(btrim(p_customer ->> 'email'));
    v_customer_phone := regexp_replace(coalesce(p_customer ->> 'phone', ''), '\D', '', 'g');
    v_customer_cpf := regexp_replace(coalesce(p_customer ->> 'cpf', ''), '\D', '', 'g');
    IF coalesce(char_length(v_customer_name), 0) NOT BETWEEN 3 AND 120
       OR v_customer_email IS NULL
       OR char_length(v_customer_email) > 254
       OR v_customer_email !~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'
       OR v_customer_phone !~ '^[0-9]{10,11}$'
       OR v_customer_cpf !~ '^[0-9]{11}$' THEN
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
    RETURN private.whatsapp_order_json(v_order_id);
EXCEPTION
    -- Two concurrent retries with the same key: the loser returns the winner's order.
    WHEN unique_violation THEN
        SELECT id INTO v_existing_id FROM public.whatsapp_orders WHERE idempotency_key = p_idempotency_key;
        IF v_existing_id IS NULL THEN
            RAISE;
        END IF;
        RETURN private.whatsapp_order_json(v_existing_id);
    -- Malformed ids or customer data that the table constraints reject.
    WHEN check_violation OR not_null_violation OR invalid_text_representation THEN
        PERFORM private.raise_domain_error('VALIDATION_FAILED', 'Confira os dados informados.');
END;
$$;

-- 6. Admin: lifecycle ----------------------------------------------------------------------------

-- Mirrors src/features/checkout/utils/whatsapp-order-lifecycle.ts.
CREATE OR REPLACE FUNCTION "private"."can_change_whatsapp_order_status"("p_from" "text", "p_to" "text") RETURNS boolean
    LANGUAGE "sql" IMMUTABLE
    SET "search_path" TO ''
    AS $$
    SELECT CASE p_from
        WHEN 'awaiting_contact' THEN p_to IN ('in_negotiation', 'converted', 'lost')
        WHEN 'in_negotiation' THEN p_to IN ('converted', 'lost')
        WHEN 'lost' THEN p_to = 'in_negotiation'
        WHEN 'expired' THEN p_to = 'in_negotiation'
        ELSE false
    END;
$$;

CREATE OR REPLACE FUNCTION "public"."update_whatsapp_order_status"("p_order_id" "uuid", "p_status" "text") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
DECLARE
    v_order public.whatsapp_orders;
    v_item record;
BEGIN
    IF NOT private.is_admin() THEN
        PERFORM private.raise_domain_error('FORBIDDEN', 'Você não tem permissão para acessar este conteúdo.');
    END IF;

    SELECT * INTO v_order FROM public.whatsapp_orders WHERE id = p_order_id FOR UPDATE;
    IF v_order.id IS NULL THEN
        PERFORM private.raise_domain_error('NOT_FOUND', 'Pedido do WhatsApp não encontrado.');
    END IF;
    IF private.can_change_whatsapp_order_status(v_order.status, p_status) IS NOT TRUE THEN
        PERFORM private.raise_domain_error('CONFLICT', 'Esta mudança de situação não é permitida para o pedido.');
    END IF;

    IF p_status = 'converted' THEN
        -- Locks every stock row first, in a stable order, so concurrent conversions cannot deadlock.
        PERFORM 1 FROM public.inventory
          WHERE variant_id IN (SELECT stock_variant_id FROM public.whatsapp_order_items WHERE whatsapp_order_id = p_order_id)
          ORDER BY variant_id
          FOR UPDATE;

        FOR v_item IN
            SELECT i.stock_variant_id, i.product_name, sum(i.quantity)::integer AS quantity,
                   greatest(0, coalesce(inv.on_hand, 0) - coalesce(inv.reserved, 0)) AS available
              FROM public.whatsapp_order_items i
              LEFT JOIN public.inventory inv ON inv.variant_id = i.stock_variant_id
             WHERE i.whatsapp_order_id = p_order_id
             GROUP BY i.stock_variant_id, i.product_name, inv.on_hand, inv.reserved
        LOOP
            IF v_item.available < v_item.quantity THEN
                PERFORM private.raise_domain_error(
                    'INSUFFICIENT_STOCK',
                    format('Estoque insuficiente para %s. Disponível: %s.', v_item.product_name, v_item.available)
                );
            END IF;
            UPDATE public.inventory
               SET on_hand = on_hand - v_item.quantity, updated_at = now()
             WHERE variant_id = v_item.stock_variant_id;
            INSERT INTO public.inventory_movements (variant_id, quantity_delta, reason)
            VALUES (v_item.stock_variant_id, -v_item.quantity, format('whatsapp_order:WA-%s', v_order.order_number));
        END LOOP;
    END IF;

    UPDATE public.whatsapp_orders
       SET status = p_status,
           converted_at = CASE WHEN p_status = 'converted' THEN now() ELSE NULL END
     WHERE id = p_order_id;

    RETURN private.whatsapp_order_json(p_order_id);
END;
$$;

-- Open orders idle for 7 days expire (WHATSAPP_ORDER_EXPIRATION_IN_DAYS in the app). Called by the
-- admin before listing; it can also be scheduled with pg_cron once the extension is enabled.
CREATE OR REPLACE FUNCTION "public"."expire_stale_whatsapp_orders"() RETURNS integer
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
DECLARE
    v_expired integer;
BEGIN
    -- Admins, the service role and scheduled jobs (run as postgres) may expire orders.
    -- IS NOT DISTINCT FROM keeps a missing role claim (NULL) from turning the check into NULL.
    IF NOT (private.is_admin() OR auth.role() IS NOT DISTINCT FROM 'service_role' OR session_user = 'postgres') THEN
        PERFORM private.raise_domain_error('FORBIDDEN', 'Você não tem permissão para acessar este conteúdo.');
    END IF;
    UPDATE public.whatsapp_orders
       SET status = 'expired'
     WHERE status IN ('awaiting_contact', 'in_negotiation')
       AND updated_at <= now() - interval '7 days';
    GET DIAGNOSTICS v_expired = ROW_COUNT;
    RETURN v_expired;
END;
$$;

REVOKE ALL ON FUNCTION "private"."raise_domain_error"("text", "text") FROM PUBLIC;
REVOKE ALL ON FUNCTION "private"."whatsapp_order_json"("uuid") FROM PUBLIC;
REVOKE ALL ON FUNCTION "private"."whatsapp_coupon_discount"("public"."coupons", "uuid", bigint, bigint) FROM PUBLIC;
REVOKE ALL ON FUNCTION "private"."can_change_whatsapp_order_status"("text", "text") FROM PUBLIC;

REVOKE ALL ON FUNCTION "public"."create_whatsapp_order"("text", "uuid", "jsonb", "jsonb", "text") FROM PUBLIC;
GRANT EXECUTE ON FUNCTION "public"."create_whatsapp_order"("text", "uuid", "jsonb", "jsonb", "text") TO "anon", "authenticated", "service_role";

REVOKE ALL ON FUNCTION "public"."update_whatsapp_order_status"("uuid", "text") FROM PUBLIC;
GRANT EXECUTE ON FUNCTION "public"."update_whatsapp_order_status"("uuid", "text") TO "authenticated", "service_role";

REVOKE ALL ON FUNCTION "public"."expire_stale_whatsapp_orders"() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION "public"."expire_stale_whatsapp_orders"() TO "authenticated", "service_role";
