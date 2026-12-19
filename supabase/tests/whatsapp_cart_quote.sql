-- Runs in the disposable database after whatsapp_orders.sql; every fixture is rolled back.
\set ON_ERROR_STOP on
BEGIN;
INSERT INTO public.categories (id, slug, name) VALUES ('91000000-0000-0000-0000-000000000001', 'quote-category', 'Quote category');
INSERT INTO public.brands (id, slug, name) VALUES ('92000000-0000-0000-0000-000000000001', 'quote-brand', 'Quote brand');
INSERT INTO public.products (id, category_id, brand_id, slug, name, active) VALUES
('93000000-0000-0000-0000-000000000001', '91000000-0000-0000-0000-000000000001', '92000000-0000-0000-0000-000000000001', 'quote-product', 'Preço atual do servidor', true);
INSERT INTO public.product_variants (id, product_id, sku, name, price_cents, active) VALUES
('94000000-0000-0000-0000-000000000001', '93000000-0000-0000-0000-000000000001', 'QUOTE-1', 'Atual', 15900, true);
INSERT INTO public.inventory (variant_id, on_hand, reserved) VALUES ('94000000-0000-0000-0000-000000000001', 8, 1);
INSERT INTO public.coupons (code, name, discount_type, discount_percentage, active, sales_channel) VALUES ('QUOTE10', 'Quote', 'percentage', 10, true, 'whatsapp');
INSERT INTO public.store_settings (key, value, is_public) VALUES ('whatsapp_order', '{"enabled":true}', true)
ON CONFLICT (key) DO UPDATE SET value = excluded.value;
INSERT INTO public.whatsapp_channels (id, label, phone_number, active) VALUES ('95000000-0000-0000-0000-000000000001', 'Quote sales', '5511999988776', true);

DO $$
DECLARE q jsonb; o jsonb; before_orders bigint; before_contacts bigint; before_sequence bigint;
BEGIN
  SELECT count(*) INTO before_orders FROM public.whatsapp_orders;
  SELECT count(*) INTO before_contacts FROM public.customer_contacts;
  SELECT last_value INTO before_sequence FROM public.whatsapp_order_number_seq;
  q := public.quote_whatsapp_cart('[{"productId":"93000000-0000-0000-0000-000000000001","variantId":null,"quantity":2,"unitPriceInCents":1}]', 'QUOTE10');
  ASSERT q #>> '{items,0,name}' = 'Preço atual do servidor', 'quote uses server product name';
  ASSERT (q #>> '{items,0,unitPriceInCents}')::integer = 15900, 'quote ignores supplied fake price';
  ASSERT (q #>> '{items,0,maxQuantity}')::integer = 7, 'quote uses live available stock';
  ASSERT (q #>> '{totals,subtotalInCents}')::integer = 31800, 'server subtotal';
  ASSERT (q #>> '{totals,discountInCents}')::integer = 3180, 'server coupon discount';
  ASSERT (q #>> '{totals,totalInCents}')::integer = 28620, 'server total';
  ASSERT (SELECT count(*) FROM public.whatsapp_orders) = before_orders, 'quote creates no order';
  ASSERT (SELECT count(*) FROM public.customer_contacts) = before_contacts, 'quote creates no contact';
  ASSERT (SELECT last_value FROM public.whatsapp_order_number_seq) = before_sequence, 'quote consumes no order number';
  o := public.create_whatsapp_order('quote-parity-test-001', '95000000-0000-0000-0000-000000000001', '{}',
    '[{"productId":"93000000-0000-0000-0000-000000000001","variantId":null,"quantity":2}]', 'QUOTE10');
  ASSERT (q #>> '{totals,subtotalInCents}')::bigint = (o ->> 'subtotal_cents')::bigint, 'quote/create subtotal parity';
  ASSERT (q #>> '{totals,discountInCents}')::bigint = (o ->> 'discount_cents')::bigint, 'quote/create discount parity';
  ASSERT (q #>> '{totals,totalInCents}')::bigint = (o ->> 'estimated_total_cents')::bigint, 'quote/create total parity';
  q := public.quote_whatsapp_cart('[{"productId":"93000000-0000-0000-0000-000000000001","variantId":null,"quantity":1}]', 'DOES-NOT-EXIST');
  ASSERT (q #>> '{couponValidation,valid}')::boolean = false, 'invalid coupon explicitly rejected';
  ASSERT (q #>> '{totals,discountInCents}')::integer = 0, 'invalid coupon promises no discount';
END $$;

-- Anonymous callers may read quotes without access to internal coupon records.
SET LOCAL ROLE anon;
DO $$
DECLARE q jsonb;
BEGIN
  q := public.quote_whatsapp_cart('[{"productId":"93000000-0000-0000-0000-000000000001","variantId":null,"quantity":1}]', NULL);
  ASSERT (q #>> '{totals,totalInCents}')::integer = 15900, 'anonymous quote supported';
  BEGIN
    PERFORM public.quote_whatsapp_cart('[{"productId":"93000000-0000-0000-0000-000000000001","variantId":null,"quantity":4},{"productId":"93000000-0000-0000-0000-000000000001","variantId":"94000000-0000-0000-0000-000000000001","quantity":4}]', NULL);
    RAISE EXCEPTION 'expected stock rejection';
  EXCEPTION WHEN raise_exception THEN
    ASSERT SQLERRM = 'INSUFFICIENT_STOCK', 'duplicate references aggregate stock consumption';
  END;
END $$;
ROLLBACK;
SELECT 'ALL WHATSAPP CART QUOTE TESTS PASSED' AS result;
