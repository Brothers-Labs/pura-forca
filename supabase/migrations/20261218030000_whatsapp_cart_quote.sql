-- Read-only WhatsApp cart quote. Only selections enter; catalog, stock and discount rules
-- are resolved by the database. No order, contact, coupon usage or sequence is modified.
CREATE OR REPLACE FUNCTION public.quote_whatsapp_cart(
  p_items jsonb,
  p_coupon_code text DEFAULT NULL
) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_item jsonb;
  v_product public.products;
  v_variant public.product_variants;
  v_coupon public.coupons;
  v_coupon_code text := nullif(upper(btrim(p_coupon_code)), '');
  v_quantity integer;
  v_available integer;
  v_requested integer;
  v_stock_quantities jsonb := '{}'::jsonb;
  v_subtotal bigint := 0;
  v_eligible_subtotal bigint := 0;
  v_discount bigint := 0;
  v_items_count integer := 0;
  v_lines jsonb := '[]'::jsonb;
  v_coupon_validation jsonb := NULL;
  v_coupon_detail text;
  v_image text;
  v_brand text;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.store_settings WHERE key = 'whatsapp_order' AND (value ->> 'enabled')::boolean IS TRUE)
     OR NOT EXISTS (SELECT 1 FROM public.whatsapp_channels WHERE active) THEN
    PERFORM private.raise_domain_error('VALIDATION_FAILED', 'A compra pelo WhatsApp está indisponível.');
  END IF;
  IF jsonb_typeof(p_items) IS DISTINCT FROM 'array' OR jsonb_array_length(p_items) = 0 THEN
    PERFORM private.raise_domain_error('VALIDATION_FAILED', 'O carrinho está vazio.');
  END IF;
  IF jsonb_array_length(p_items) > 50 THEN
    PERFORM private.raise_domain_error('VALIDATION_FAILED', 'O pedido tem itens demais.');
  END IF;

  IF v_coupon_code IS NOT NULL THEN
    SELECT * INTO v_coupon FROM public.coupons WHERE code = v_coupon_code;
    IF v_coupon.id IS NULL THEN
      v_coupon_validation := jsonb_build_object('valid', false, 'message', 'Cupom não encontrado. Confira o código digitado.');
    END IF;
  END IF;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items) LOOP
    v_quantity := (v_item ->> 'quantity')::integer;
    IF v_quantity IS NULL OR v_quantity < 1 OR v_quantity > 999 THEN
      PERFORM private.raise_domain_error('VALIDATION_FAILED', 'Quantidade inválida.');
    END IF;
    SELECT * INTO v_product FROM public.products WHERE id = (v_item ->> 'productId')::uuid AND active;
    IF v_product.id IS NULL THEN
      PERFORM private.raise_domain_error('PRODUCT_UNAVAILABLE', 'Produto indisponível no momento.');
    END IF;
    IF v_item ->> 'variantId' IS NULL THEN
      SELECT * INTO v_variant FROM public.product_variants
       WHERE product_id = v_product.id AND active ORDER BY price_cents, id LIMIT 1;
    ELSE
      SELECT * INTO v_variant FROM public.product_variants
       WHERE id = (v_item ->> 'variantId')::uuid AND product_id = v_product.id AND active;
    END IF;
    IF v_variant.id IS NULL THEN
      PERFORM private.raise_domain_error('PRODUCT_UNAVAILABLE', 'Produto indisponível no momento.');
    END IF;
    SELECT greatest(0, on_hand - reserved) INTO v_available FROM public.inventory WHERE variant_id = v_variant.id;
    v_requested := coalesce((v_stock_quantities ->> v_variant.id::text)::integer, 0) + v_quantity;
    IF coalesce(v_available, 0) < v_requested THEN
      PERFORM private.raise_domain_error('INSUFFICIENT_STOCK', format('Estoque insuficiente para %s. Disponível: %s.', v_product.name, coalesce(v_available, 0)));
    END IF;
    v_stock_quantities := jsonb_set(v_stock_quantities, ARRAY[v_variant.id::text], to_jsonb(v_requested));
    SELECT name INTO v_brand FROM public.brands WHERE id = v_product.brand_id;
    SELECT url INTO v_image FROM public.product_images WHERE product_id = v_product.id
      ORDER BY position, id LIMIT 1;
    v_lines := v_lines || jsonb_build_object(
      'id', CASE WHEN v_item ->> 'variantId' IS NULL THEN v_product.id::text ELSE v_product.id::text || ':' || (v_item ->> 'variantId') END,
      'productId', v_product.id,
      'variantId', v_item -> 'variantId',
      'slug', v_product.slug,
      'sku', v_variant.sku,
      'name', v_product.name,
      'variantName', CASE WHEN v_item ->> 'variantId' IS NULL THEN NULL ELSE v_variant.name END,
      'brandName', coalesce(v_brand, ''),
      'imageUrl', v_image,
      'categoryId', coalesce(v_product.category_id::text, ''),
      'manufacturerId', coalesce(to_jsonb(v_product) ->> 'manufacturer_id', ''),
      'unitPriceInCents', v_variant.price_cents,
      'lineTotalInCents', v_variant.price_cents * v_quantity,
      'compareAtPriceInCents', v_variant.compare_at_price_cents,
      'quantity', v_quantity,
      'maxQuantity', coalesce(v_available, 0),
      'addedAt', now()
    );
    v_subtotal := v_subtotal + v_variant.price_cents * v_quantity;
    v_items_count := v_items_count + v_quantity;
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
    BEGIN
      v_discount := private.whatsapp_coupon_discount(v_coupon, auth.uid(), v_subtotal, v_eligible_subtotal);
      v_coupon_validation := jsonb_build_object('valid', true, 'discountInCents', v_discount,
        'freeShipping', v_coupon.discount_type = 'free_shipping', 'eligibleSubtotalInCents', v_eligible_subtotal);
    EXCEPTION WHEN raise_exception THEN
      IF SQLERRM <> 'COUPON_INVALID' THEN RAISE; END IF;
      GET STACKED DIAGNOSTICS v_coupon_detail = PG_EXCEPTION_DETAIL;
      v_discount := 0;
      v_coupon_validation := jsonb_build_object('valid', false, 'message', coalesce(nullif(v_coupon_detail, ''), 'Cupom inválido.'));
    END;
  END IF;

  RETURN jsonb_build_object('items', v_lines, 'totals', jsonb_build_object(
    'itemsCount', v_items_count, 'subtotalInCents', v_subtotal, 'discountInCents', v_discount,
    'shippingInCents', 0, 'paymentDiscountInCents', 0, 'totalInCents', v_subtotal - v_discount
  ), 'couponValidation', v_coupon_validation);
EXCEPTION WHEN invalid_text_representation OR numeric_value_out_of_range THEN
  PERFORM private.raise_domain_error('VALIDATION_FAILED', 'Confira os itens informados.');
END;
$$;
ALTER FUNCTION public.quote_whatsapp_cart(jsonb, text) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.quote_whatsapp_cart(jsonb, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.quote_whatsapp_cart(jsonb, text) TO anon, authenticated;
