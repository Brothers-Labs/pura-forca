-- Integration test for supabase/migrations/20261216000000_whatsapp_orders.sql,
-- 20261217000000_customer_contacts.sql, 20261218000000_optional_whatsapp_cpf.sql and
-- 20261218010000_optional_whatsapp_identification.sql.
-- Runs ONLY against a disposable local database, never against the remote project:
--   docker run -d --name pf-sqltest -e POSTGRES_PASSWORD=postgres public.ecr.aws/supabase/postgres:17.12.0.000
--   apply supabase/migrations/*.sql in order as postgres (the baseline stops at the storage
--   buckets, which this image lacks; nothing after that point is needed here), then:
--   docker exec pf-sqltest psql -h localhost -U supabase_admin -d postgres -f /tmp/whatsapp_orders.sql
-- It ends with "ALL WHATSAPP ORDER TESTS PASSED"; any failed assertion stops it with an error.
-- With the Supabase CLI: `supabase db reset --no-seed`, then run this file with psql.
\set ON_ERROR_STOP on

-- Fixtures (as postgres) -------------------------------------------------------------------------
INSERT INTO auth.users (id, email) VALUES
  ('00000000-0000-0000-0000-0000000000a1', 'admin@test.local'),
  ('00000000-0000-0000-0000-0000000000c1', 'customer@test.local'),
  ('00000000-0000-0000-0000-0000000000c2', 'other@test.local')
ON CONFLICT DO NOTHING;
INSERT INTO public.profiles (id) VALUES
  ('00000000-0000-0000-0000-0000000000a1'), ('00000000-0000-0000-0000-0000000000c1'),
  ('00000000-0000-0000-0000-0000000000c2')
ON CONFLICT DO NOTHING;
INSERT INTO public.user_roles (user_id, role) VALUES ('00000000-0000-0000-0000-0000000000a1', 'admin')
ON CONFLICT DO NOTHING;

INSERT INTO public.categories (id, slug, name) VALUES ('10000000-0000-0000-0000-000000000001', 'whey', 'Whey');
INSERT INTO public.brands (id, slug, name) VALUES ('20000000-0000-0000-0000-000000000001', 'marca', 'Marca');
INSERT INTO public.products (id, category_id, brand_id, slug, name, active) VALUES
  ('30000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001', 'whey-a', 'Whey A', true),
  ('30000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000001', NULL, 'creatina', 'Creatina', true);
INSERT INTO public.product_variants (id, product_id, sku, name, price_cents, active) VALUES
  ('40000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000000001', 'WHEY-CHOC', 'Chocolate', 15000, true),
  ('40000000-0000-0000-0000-000000000002', '30000000-0000-0000-0000-000000000001', 'WHEY-BAU', 'Baunilha', 16000, true),
  ('40000000-0000-0000-0000-000000000003', '30000000-0000-0000-0000-000000000002', 'CREA-300', '300g', 9000, true);
INSERT INTO public.inventory (variant_id, on_hand, reserved) VALUES
  ('40000000-0000-0000-0000-000000000001', 5, 0),
  ('40000000-0000-0000-0000-000000000002', 5, 0),
  ('40000000-0000-0000-0000-000000000003', 3, 1);

INSERT INTO public.store_settings (key, value, is_public) VALUES
  ('store_name', '"Loja de Teste"', true),
  ('whatsapp_order', '{"enabled":true,"greeting":"Olá do banco"}', true);
INSERT INTO public.whatsapp_channels (id, label, phone_number, active) VALUES
  ('50000000-0000-0000-0000-000000000001', 'Vendas', '5547999658995', true),
  ('50000000-0000-0000-0000-000000000002', 'Inativo', '5547999658996', false);

INSERT INTO public.coupons (code, name, discount_type, discount_percentage, active, sales_channel) VALUES
  ('WHATSAPP-AMIGOS', 'Amigos', 'percentage', 10, true, 'whatsapp'),
  ('SITE10', 'Site', 'percentage', 10, true, 'site');
INSERT INTO public.coupons (id, code, name, discount_type, discount_cents, active) VALUES
  ('60000000-0000-0000-0000-000000000001', 'MARCA20', 'Marca', 'fixed', 2000, true);
INSERT INTO public.coupon_brands (coupon_id, brand_id) VALUES
  ('60000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001');

CREATE FUNCTION pg_temp.expect_error(p_sql text, p_code text, p_detail text) RETURNS void
LANGUAGE plpgsql AS $$
DECLARE v_message text; v_detail text;
BEGIN
  EXECUTE p_sql;
  RAISE EXCEPTION 'expected % but the statement succeeded', p_code;
EXCEPTION WHEN raise_exception THEN
  GET STACKED DIAGNOSTICS v_message = MESSAGE_TEXT, v_detail = PG_EXCEPTION_DETAIL;
  IF v_message LIKE 'expected %' THEN RAISE; END IF;
  IF v_message <> p_code OR v_detail IS DISTINCT FROM p_detail THEN
    RAISE EXCEPTION 'expected % / %, got % / %', p_code, p_detail, v_message, v_detail;
  END IF;
END;
$$;
GRANT EXECUTE ON FUNCTION pg_temp.expect_error(text, text, text) TO anon, authenticated;

\set customer '{"name":"Maria Silva","email":"Maria@Email.com ","phone":"(47) 99999-1234","cpf":"529.982.247-25"}'

-- 1. Visitor registers an order with the WhatsApp coupon ------------------------------------------
BEGIN;
SET LOCAL role anon;
SET LOCAL request.jwt.claims = '{"role":"anon"}';
SELECT set_config('test.result_1', public.create_whatsapp_order(
  'idem-key-0001', '50000000-0000-0000-0000-000000000001', :'customer',
  '[{"productId":"30000000-0000-0000-0000-000000000001","variantId":"40000000-0000-0000-0000-000000000002","quantity":2},
    {"productId":"30000000-0000-0000-0000-000000000002","variantId":null,"quantity":1}]',
  ' whatsapp-amigos ')::text, true);
DO $$
DECLARE o jsonb := current_setting('test.result_1')::jsonb;
BEGIN
  ASSERT o->>'order_number' = '1001', 'first number is 1001: ' || (o->>'order_number');
  ASSERT (o->>'subtotal_cents')::bigint = 41000, 'subtotal 2x16000 + 9000';
  ASSERT (o->>'discount_cents')::bigint = 4100, 'discount 10%';
  ASSERT (o->>'estimated_total_cents')::bigint = 36900, 'total';
  ASSERT o->>'coupon_code' = 'WHATSAPP-AMIGOS', 'normalized coupon code';
  ASSERT o->>'customer_email' = 'maria@email.com', 'email normalized';
  ASSERT o->>'customer_phone' = '47999991234' AND o->>'customer_cpf' = '52998224725', 'digits only';
  ASSERT o->>'customer_id' IS NULL, 'visitor has no customer id';
  ASSERT jsonb_array_length(o->'whatsapp_order_items') = 2, 'two items';
  ASSERT o->'whatsapp_order_items'->1->>'variant_id' IS NULL, 'default variant is not exposed as a pick';
  ASSERT o->'whatsapp_order_items'->1->>'stock_variant_id' = '40000000-0000-0000-0000-000000000003', 'default variant backs stock';
  ASSERT o->'whatsapp_order_items'->0->>'variant_name' = 'Baunilha', 'picked variant name';
END $$;
COMMIT;

-- 2. Retrying the same key returns the same order --------------------------------------------------
BEGIN;
SET LOCAL role anon;
SET LOCAL request.jwt.claims = '{"role":"anon"}';
DO $$
DECLARE o jsonb;
BEGIN
  o := public.create_whatsapp_order('idem-key-0001', '50000000-0000-0000-0000-000000000001',
    '{"name":"Outro","email":"x@y.com","phone":"4799999999","cpf":"52998224725"}',
    '[{"productId":"30000000-0000-0000-0000-000000000002","variantId":null,"quantity":1}]', NULL);
  ASSERT o->>'order_number' = '1001', 'idempotent retry';
END $$;
COMMIT;

-- 3. Rejections, as a visitor ----------------------------------------------------------------------
BEGIN;
SET LOCAL role anon;
SET LOCAL request.jwt.claims = '{"role":"anon"}';
SELECT pg_temp.expect_error(
  $q$SELECT public.create_whatsapp_order('idem-key-0002', '50000000-0000-0000-0000-000000000001',
    '{"name":"Maria Silva","email":"m@e.com","phone":"4799999999","cpf":"52998224725"}',
    '[{"productId":"30000000-0000-0000-0000-000000000002","variantId":null,"quantity":1}]', 'SITE10')$q$,
  'COUPON_INVALID', 'Este cupom é válido somente para compras pelo site.');
SELECT pg_temp.expect_error(
  $q$SELECT public.create_whatsapp_order('idem-key-0003', '50000000-0000-0000-0000-000000000001',
    '{"name":"Maria Silva","email":"m@e.com","phone":"4799999999","cpf":"52998224725"}',
    '[{"productId":"30000000-0000-0000-0000-000000000002","variantId":null,"quantity":3}]', NULL)$q$,
  'INSUFFICIENT_STOCK', 'Estoque insuficiente para Creatina. Disponível: 2.');
SELECT pg_temp.expect_error(
  $q$SELECT public.create_whatsapp_order('idem-key-0004', '50000000-0000-0000-0000-000000000002',
    '{"name":"Maria Silva","email":"m@e.com","phone":"4799999999","cpf":"52998224725"}',
    '[{"productId":"30000000-0000-0000-0000-000000000002","variantId":null,"quantity":1}]', NULL)$q$,
  'VALIDATION_FAILED', 'A compra pelo WhatsApp está indisponível.');
SELECT pg_temp.expect_error(
  $q$SELECT public.create_whatsapp_order('idem-key-0005', '50000000-0000-0000-0000-000000000001',
    '{"name":"Maria Silva","email":"m@e.com","phone":"4799999999","cpf":"52998224725"}',
    '[{"productId":"30000000-0000-0000-0000-000000000002","variantId":null,"quantity":1}]', 'MARCA20')$q$,
  'COUPON_INVALID', 'Nenhum produto do carrinho é elegível para este cupom.');
SELECT pg_temp.expect_error(
  $q$SELECT public.create_whatsapp_order('idem-key-0006', '50000000-0000-0000-0000-000000000001',
    '{"name":"Maria Silva","email":"m@e.com","phone":"123","cpf":"52998224725"}',
    '[{"productId":"30000000-0000-0000-0000-000000000002","variantId":null,"quantity":1}]', NULL)$q$,
  'VALIDATION_FAILED', 'Confira os dados informados.');
SELECT pg_temp.expect_error(
  $q$SELECT public.create_whatsapp_order('idem-key-0007', '50000000-0000-0000-0000-000000000001',
    '{"name":"Maria Silva","email":"m@e.com","phone":"4799999999","cpf":"52998224725"}',
    '[{"productId":"not-a-uuid","variantId":null,"quantity":1}]', NULL)$q$,
  'VALIDATION_FAILED', 'Confira os dados informados.');
SELECT pg_temp.expect_error(
  $q$SELECT public.create_whatsapp_order('idem-key-0008', '50000000-0000-0000-0000-000000000001',
    '{"name":"Maria Silva","email":"m@e.com","phone":"4799999999","cpf":"52998224725"}',
    '[]', NULL)$q$,
  'VALIDATION_FAILED', 'O carrinho está vazio.');
COMMIT;

-- 4. Brand-restricted fixed coupon applies to the eligible item only, for a signed-in customer ----
BEGIN;
SET LOCAL role authenticated;
SET LOCAL request.jwt.claims = '{"role":"authenticated","sub":"00000000-0000-0000-0000-0000000000c1"}';
SET LOCAL request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000c1';
DO $$
DECLARE o jsonb;
BEGIN
  o := public.create_whatsapp_order('idem-key-0009', '50000000-0000-0000-0000-000000000001',
    '{"name":"Cliente Teste","email":"c@e.com","phone":"4799999999","cpf":"52998224725"}',
    '[{"productId":"30000000-0000-0000-0000-000000000001","variantId":null,"quantity":1}]', 'MARCA20');
  ASSERT o->>'order_number' = '1002', 'second number';
  ASSERT (o->>'subtotal_cents')::bigint = 15000 AND (o->>'discount_cents')::bigint = 2000, 'fixed discount';
  ASSERT o->>'customer_id' = '00000000-0000-0000-0000-0000000000c1', 'signed-in customer linked';
END $$;
-- Customers read only the orders placed while signed in, and cannot change them.
DO $$
BEGIN
  ASSERT (SELECT count(*) FROM public.whatsapp_orders) = 1, 'RLS shows only the own order';
  ASSERT (SELECT order_number FROM public.whatsapp_orders) = 1002, 'the signed-in order';
  ASSERT (SELECT count(*) FROM public.whatsapp_order_items) = 1, 'only the own items';
  ASSERT (SELECT count(*) FROM public.customer_contacts) = 0, 'contacts are admin-only';
END $$;
SELECT pg_temp.expect_error(
  $q$SELECT public.update_whatsapp_order_status((SELECT id FROM public.whatsapp_orders LIMIT 1), 'lost')$q$,
  'FORBIDDEN', 'Você não tem permissão para acessar este conteúdo.');
COMMIT;

-- Through the API the session user is authenticator, never postgres.
BEGIN;
SET LOCAL SESSION AUTHORIZATION authenticator;
SET LOCAL role authenticated;
SET LOCAL request.jwt.claims = '{"role":"authenticated","sub":"00000000-0000-0000-0000-0000000000c1"}';
SET LOCAL request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000c1';
SELECT pg_temp.expect_error($q$SELECT public.expire_stale_whatsapp_orders()$q$,
  'FORBIDDEN', 'Você não tem permissão para acessar este conteúdo.');
COMMIT;

-- Visitors have no table access at all.
BEGIN;
SET LOCAL role anon;
DO $$
BEGIN
  PERFORM 1 FROM public.whatsapp_orders;
  RAISE EXCEPTION 'anon must not read whatsapp_orders';
EXCEPTION WHEN insufficient_privilege THEN NULL;
END $$;
COMMIT;

-- 5. Admin lifecycle ------------------------------------------------------------------------------
BEGIN;
SET LOCAL role authenticated;
SET LOCAL request.jwt.claims = '{"role":"authenticated","sub":"00000000-0000-0000-0000-0000000000a1"}';
SET LOCAL request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000a1';
DO $$
DECLARE
  v_id uuid := (SELECT id FROM public.whatsapp_orders WHERE order_number = 1001);
  o jsonb;
BEGIN
  ASSERT (SELECT count(*) FROM public.whatsapp_orders) = 2, 'admin reads every order';
  o := public.update_whatsapp_order_status(v_id, 'in_negotiation');
  ASSERT o->>'status' = 'in_negotiation', 'negotiation';
  o := public.update_whatsapp_order_status(v_id, 'converted');
  ASSERT o->>'status' = 'converted' AND o->>'converted_at' IS NOT NULL, 'converted';
END $$;
SELECT pg_temp.expect_error(
  $q$SELECT public.update_whatsapp_order_status((SELECT id FROM public.whatsapp_orders WHERE order_number = 1001), 'lost')$q$,
  'CONFLICT', 'Esta mudança de situação não é permitida para o pedido.');
COMMIT;

DO $$
BEGIN
  ASSERT (SELECT on_hand FROM public.inventory WHERE variant_id = '40000000-0000-0000-0000-000000000002') = 3, 'baunilha 5-2';
  ASSERT (SELECT on_hand FROM public.inventory WHERE variant_id = '40000000-0000-0000-0000-000000000003') = 2, 'creatina 3-1';
  ASSERT (SELECT on_hand FROM public.inventory WHERE variant_id = '40000000-0000-0000-0000-000000000001') = 5, 'untouched';
  ASSERT (SELECT count(*) FROM public.inventory_movements WHERE reason = 'whatsapp_order:WA-1001') = 2, 'movements';
END $$;

-- Conversion fails without stock and changes nothing.
UPDATE public.inventory SET on_hand = 0 WHERE variant_id = '40000000-0000-0000-0000-000000000001';
BEGIN;
SET LOCAL role authenticated;
SET LOCAL request.jwt.claims = '{"role":"authenticated","sub":"00000000-0000-0000-0000-0000000000a1"}';
SET LOCAL request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000a1';
SELECT pg_temp.expect_error(
  $q$SELECT public.update_whatsapp_order_status((SELECT id FROM public.whatsapp_orders WHERE order_number = 1002), 'converted')$q$,
  'INSUFFICIENT_STOCK', 'Estoque insuficiente para Whey A. Disponível: 0.');
COMMIT;
DO $$
BEGIN
  ASSERT (SELECT status FROM public.whatsapp_orders WHERE order_number = 1002) = 'awaiting_contact', 'unchanged';
END $$;

-- 6. Expiration -----------------------------------------------------------------------------------
ALTER TABLE public.whatsapp_orders DISABLE TRIGGER pura_forca_touch_updated_at;
UPDATE public.whatsapp_orders SET updated_at = now() - interval '8 days';
ALTER TABLE public.whatsapp_orders ENABLE TRIGGER pura_forca_touch_updated_at;
BEGIN;
SET LOCAL role authenticated;
SET LOCAL request.jwt.claims = '{"role":"authenticated","sub":"00000000-0000-0000-0000-0000000000a1"}';
SET LOCAL request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000a1';
DO $$
BEGIN
  ASSERT public.expire_stale_whatsapp_orders() = 1, 'only the open order expires';
  ASSERT (SELECT status FROM public.whatsapp_orders WHERE order_number = 1002) = 'expired', 'expired';
  ASSERT (SELECT status FROM public.whatsapp_orders WHERE order_number = 1001) = 'converted', 'converted stays';
END $$;
SELECT pg_temp.expect_error(
  $q$SELECT public.update_whatsapp_order_status((SELECT id FROM public.whatsapp_orders WHERE order_number = 1002), 'converted')$q$,
  'CONFLICT', 'Esta mudança de situação não é permitida para o pedido.');
DO $$
BEGIN
  ASSERT public.update_whatsapp_order_status((SELECT id FROM public.whatsapp_orders WHERE order_number = 1002), 'in_negotiation')->>'status' = 'in_negotiation', 'reopened';
END $$;
COMMIT;

-- 7. Null inputs never bypass the checks ---------------------------------------------------------
BEGIN;
SET LOCAL role authenticated;
SET LOCAL request.jwt.claims = '{"role":"authenticated","sub":"00000000-0000-0000-0000-0000000000a1"}';
SET LOCAL request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000a1';
SELECT pg_temp.expect_error(
  $q$SELECT public.update_whatsapp_order_status((SELECT id FROM public.whatsapp_orders WHERE order_number = 1002), NULL)$q$,
  'CONFLICT', 'Esta mudança de situação não é permitida para o pedido.');
COMMIT;
-- 8. Customer contacts ---------------------------------------------------------------------------
-- Orders 1001 (visitor) and 1002 (signed in) share the CPF: one contact, latest details, linked.
DO $$
DECLARE c public.customer_contacts;
BEGIN
  ASSERT (SELECT count(*) FROM public.customer_contacts) = 1, 'one contact per CPF';
  SELECT * INTO c FROM public.customer_contacts WHERE cpf = '52998224725';
  ASSERT c.whatsapp_orders_count = 2, 'two orders, the idempotent retry not counted';
  ASSERT c.name = 'Cliente Teste' AND c.email = 'c@e.com' AND c.phone = '4799999999', 'latest details';
  ASSERT c.customer_id = '00000000-0000-0000-0000-0000000000c1', 'linked to the signed-in account';
  ASSERT (SELECT count(*) FROM public.whatsapp_orders WHERE contact_id = c.id) = 2, 'orders point to the contact';
END $$;

-- A later visitor order keeps the linked account; a new CPF creates another contact.
BEGIN;
SET LOCAL role anon;
SET LOCAL request.jwt.claims = '{"role":"anon"}';
DO $$
BEGIN
  PERFORM public.create_whatsapp_order('idem-key-0010', '50000000-0000-0000-0000-000000000001',
    '{"name":"Maria Souza","email":"maria@novo.com","phone":"47988887777","cpf":"529.982.247-25"}',
    '[{"productId":"30000000-0000-0000-0000-000000000001","variantId":"40000000-0000-0000-0000-000000000002","quantity":1}]', NULL);
  PERFORM public.create_whatsapp_order('idem-key-0011', '50000000-0000-0000-0000-000000000001',
    '{"name":"João Lima","email":"joao@email.com","phone":"4733334444","cpf":"111.444.777-35"}',
    '[{"productId":"30000000-0000-0000-0000-000000000001","variantId":"40000000-0000-0000-0000-000000000002","quantity":1}]', NULL);
  -- A retry of an order already registered changes no contact.
  PERFORM public.create_whatsapp_order('idem-key-0011', '50000000-0000-0000-0000-000000000001',
    '{"name":"João Lima","email":"joao@email.com","phone":"4733334444","cpf":"11144477735"}',
    '[{"productId":"30000000-0000-0000-0000-000000000001","variantId":"40000000-0000-0000-0000-000000000002","quantity":1}]', NULL);
END $$;
COMMIT;
DO $$
DECLARE c public.customer_contacts;
BEGIN
  ASSERT (SELECT count(*) FROM public.customer_contacts) = 2, 'two contacts';
  SELECT * INTO c FROM public.customer_contacts WHERE cpf = '52998224725';
  ASSERT c.whatsapp_orders_count = 3 AND c.email = 'maria@novo.com' AND c.name = 'Maria Souza', 'refreshed';
  ASSERT c.customer_id = '00000000-0000-0000-0000-0000000000c1', 'visitor order keeps the link';
  SELECT * INTO c FROM public.customer_contacts WHERE cpf = '11144477735';
  ASSERT c.whatsapp_orders_count = 1 AND c.customer_id IS NULL, 'new visitor contact';
  ASSERT c.last_whatsapp_order_at IS NOT NULL, 'last order date';
END $$;

-- Admins read contacts and list accounts; customers and visitors cannot.
BEGIN;
SET LOCAL role authenticated;
SET LOCAL request.jwt.claims = '{"role":"authenticated","sub":"00000000-0000-0000-0000-0000000000a1"}';
SET LOCAL request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000a1';
DO $$
BEGIN
  ASSERT (SELECT count(*) FROM public.customer_contacts) = 2, 'admin reads contacts';
  ASSERT (SELECT count(*) FROM public.list_customer_accounts()) = 3, 'admin lists accounts';
  ASSERT (SELECT email FROM public.list_customer_accounts() WHERE id = '00000000-0000-0000-0000-0000000000c1') = 'customer@test.local', 'account e-mail';
  ASSERT (SELECT 'admin' = ANY (a.roles) FROM public.list_customer_accounts() a WHERE a.id = '00000000-0000-0000-0000-0000000000a1'), 'account roles';
END $$;
COMMIT;
BEGIN;
SET LOCAL role authenticated;
SET LOCAL request.jwt.claims = '{"role":"authenticated","sub":"00000000-0000-0000-0000-0000000000c2"}';
SET LOCAL request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000c2';
DO $$
BEGIN
  ASSERT (SELECT count(*) FROM public.whatsapp_orders) = 0, 'another customer sees no order';
  ASSERT (SELECT count(*) FROM public.whatsapp_order_items) = 0, 'nor their items';
  ASSERT (SELECT count(*) FROM public.customer_contacts) = 0, 'nor contacts';
END $$;
SELECT pg_temp.expect_error($q$SELECT * FROM public.list_customer_accounts()$q$,
  'FORBIDDEN', 'Você não tem permissão para acessar este conteúdo.');
COMMIT;
BEGIN;
SET LOCAL role anon;
DO $$
BEGIN
  PERFORM 1 FROM public.customer_contacts;
  RAISE EXCEPTION 'anon must not read customer_contacts';
EXCEPTION WHEN insufficient_privilege THEN NULL;
END $$;
DO $$
BEGIN
  PERFORM public.list_customer_accounts();
  RAISE EXCEPTION 'anon must not list accounts';
EXCEPTION WHEN insufficient_privilege THEN NULL;
END $$;
COMMIT;

-- 9. Optional CPF ---------------------------------------------------------------------------------
-- Without CPF the order joins the contact with the same e-mail; a later CPF completes it; a
-- different CPF under the same e-mail is another person.
BEGIN;
SET LOCAL role anon;
SET LOCAL request.jwt.claims = '{"role":"anon"}';
SELECT pg_temp.expect_error(
  $q$SELECT public.create_whatsapp_order('idem-key-0020', '50000000-0000-0000-0000-000000000001',
    '{"name":"Ana Costa","email":"ana@email.com","phone":"4799999999","cpf":"123"}',
    '[{"productId":"30000000-0000-0000-0000-000000000001","variantId":"40000000-0000-0000-0000-000000000002","quantity":1}]', NULL)$q$,
  'VALIDATION_FAILED', 'Confira os dados informados.');
DO $$
DECLARE o jsonb;
BEGIN
  o := public.create_whatsapp_order('idem-key-0021', '50000000-0000-0000-0000-000000000001',
    '{"name":"Ana Costa","email":"ana@email.com","phone":"4799999999"}',
    '[{"productId":"30000000-0000-0000-0000-000000000001","variantId":"40000000-0000-0000-0000-000000000002","quantity":1}]', NULL);
  ASSERT o ? 'customer_cpf' AND o->>'customer_cpf' IS NULL, 'order without CPF';
  PERFORM public.create_whatsapp_order('idem-key-0022', '50000000-0000-0000-0000-000000000001',
    '{"name":"Ana Costa","email":"Ana@Email.com","phone":"4799999999","cpf":"   "}',
    '[{"productId":"30000000-0000-0000-0000-000000000001","variantId":"40000000-0000-0000-0000-000000000002","quantity":1}]', NULL);
  PERFORM public.create_whatsapp_order('idem-key-0023', '50000000-0000-0000-0000-000000000001',
    '{"name":"Ana Costa","email":"ana@email.com","phone":"4799999999","cpf":"390.533.447-05"}',
    '[{"productId":"30000000-0000-0000-0000-000000000001","variantId":"40000000-0000-0000-0000-000000000002","quantity":1}]', NULL);
  PERFORM public.create_whatsapp_order('idem-key-0024', '50000000-0000-0000-0000-000000000001',
    '{"name":"João Lima","email":"joao@email.com","phone":"4733334444"}',
    '[{"productId":"30000000-0000-0000-0000-000000000001","variantId":"40000000-0000-0000-0000-000000000002","quantity":1}]', NULL);
  PERFORM public.create_whatsapp_order('idem-key-0025', '50000000-0000-0000-0000-000000000001',
    '{"name":"Pedro Lima","email":"joao@email.com","phone":"4733334444","cpf":"935.411.347-80"}',
    '[{"productId":"30000000-0000-0000-0000-000000000001","variantId":"40000000-0000-0000-0000-000000000002","quantity":1}]', NULL);
END $$;
COMMIT;
DO $$
DECLARE c public.customer_contacts;
BEGIN
  ASSERT (SELECT count(*) FROM public.customer_contacts) = 4, 'one new contact per person';
  SELECT * INTO c FROM public.customer_contacts WHERE cpf = '39053344705';
  ASSERT c.email = 'ana@email.com' AND c.whatsapp_orders_count = 3, 'orders without CPF joined by e-mail, then completed';
  ASSERT (SELECT count(*) FROM public.whatsapp_orders WHERE contact_id = c.id AND customer_cpf IS NULL) = 2, 'orders keep no CPF';
  SELECT * INTO c FROM public.customer_contacts WHERE cpf = '11144477735';
  ASSERT c.whatsapp_orders_count = 2, 'order without CPF joins the contact with the same e-mail';
  SELECT * INTO c FROM public.customer_contacts WHERE cpf = '93541134780';
  ASSERT c.whatsapp_orders_count = 1 AND c.name = 'Pedro Lima', 'another CPF under the same e-mail is another contact';
  ASSERT (SELECT count(*) FROM public.whatsapp_orders WHERE contact_id IS NULL) = 0, 'every order has a contact';
END $$;

-- 10. All WhatsApp identification fields are optional ---------------------------------------------
-- Empty/name-only visitors have no contact key. They must not register fictitious contacts or
-- accidentally join one another; populated fields keep their existing validation.
BEGIN;
SET LOCAL role anon;
SET LOCAL request.jwt.claims = '{"role":"anon"}';
DO $$
DECLARE o jsonb; retry jsonb;
BEGIN
  o := public.create_whatsapp_order('idem-optional-0030', '50000000-0000-0000-0000-000000000001', '{}',
    '[{"productId":"30000000-0000-0000-0000-000000000001","variantId":"40000000-0000-0000-0000-000000000002","quantity":1}]', 'WHATSAPP-AMIGOS');
  ASSERT o->>'customer_name' IS NULL AND o->>'customer_email' IS NULL
     AND o->>'customer_phone' IS NULL AND o->>'customer_cpf' IS NULL, 'anonymous fields are NULL';
  ASSERT o->>'contact_id' IS NULL, 'anonymous order has no contact';
  ASSERT (o->>'subtotal_cents')::bigint = 16000 AND (o->>'discount_cents')::bigint = 1600, 'anonymous order priced on server';
  retry := public.create_whatsapp_order('idem-optional-0030', '50000000-0000-0000-0000-000000000001', '{}',
    '[{"productId":"30000000-0000-0000-0000-000000000001","variantId":"40000000-0000-0000-0000-000000000002","quantity":1}]', 'WHATSAPP-AMIGOS');
  ASSERT retry->>'id' = o->>'id', 'anonymous retry is idempotent';
  PERFORM public.create_whatsapp_order('idem-optional-0031', '50000000-0000-0000-0000-000000000001',
    '{"name":"  ","email":null,"phone":" ","cpf":null}',
    '[{"productId":"30000000-0000-0000-0000-000000000001","variantId":"40000000-0000-0000-0000-000000000002","quantity":1}]', NULL);
  PERFORM public.create_whatsapp_order('idem-optional-0032', '50000000-0000-0000-0000-000000000001', '{"name":"Nome Sem Contato"}',
    '[{"productId":"30000000-0000-0000-0000-000000000001","variantId":"40000000-0000-0000-0000-000000000002","quantity":1}]', NULL);
END $$;
SELECT pg_temp.expect_error(
  $q$SELECT public.create_whatsapp_order('idem-optional-invalid-1', '50000000-0000-0000-0000-000000000001', '{"email":"invalid"}',
    '[{"productId":"30000000-0000-0000-0000-000000000001","quantity":1}]', NULL)$q$,
  'VALIDATION_FAILED', 'Confira os dados informados.');
SELECT pg_temp.expect_error(
  $q$SELECT public.create_whatsapp_order('idem-optional-invalid-2', '50000000-0000-0000-0000-000000000001', '{"phone":"abc"}',
    '[{"productId":"30000000-0000-0000-0000-000000000001","quantity":1}]', NULL)$q$,
  'VALIDATION_FAILED', 'Confira os dados informados.');
SELECT pg_temp.expect_error(
  $q$SELECT public.create_whatsapp_order('idem-optional-invalid-3', '50000000-0000-0000-0000-000000000001', '{"name":true}',
    '[{"productId":"30000000-0000-0000-0000-000000000001","quantity":1}]', NULL)$q$,
  'VALIDATION_FAILED', 'Confira os dados informados.');
SELECT pg_temp.expect_error(
  $q$SELECT public.create_whatsapp_order('idem-optional-invalid-4', '50000000-0000-0000-0000-000000000001', '{"cpf":"abc"}',
    '[{"productId":"30000000-0000-0000-0000-000000000001","quantity":1}]', NULL)$q$,
  'VALIDATION_FAILED', 'Confira os dados informados.');
SELECT pg_temp.expect_error(
  $q$SELECT public.create_whatsapp_order('idem-optional-invalid-5', '50000000-0000-0000-0000-000000000001', '[]',
    '[{"productId":"30000000-0000-0000-0000-000000000001","quantity":1}]', NULL)$q$,
  'VALIDATION_FAILED', 'Confira os dados informados.');
COMMIT;
DO $$
BEGIN
  ASSERT (SELECT count(*) FROM public.customer_contacts) = 4, 'anonymous/name-only orders create no fake contact';
  ASSERT (SELECT count(*) FROM public.whatsapp_orders WHERE contact_id IS NULL) = 3, 'separate anonymous orders';
END $$;

-- A partial order can identify the existing contact without erasing its stored details.
BEGIN;
SET LOCAL role anon;
SET LOCAL request.jwt.claims = '{"role":"anon"}';
DO $$
BEGIN
  PERFORM public.create_whatsapp_order('idem-optional-0033', '50000000-0000-0000-0000-000000000001', '{"email":" ANA@EMAIL.COM "}',
    '[{"productId":"30000000-0000-0000-0000-000000000001","variantId":"40000000-0000-0000-0000-000000000002","quantity":1}]', NULL);
  PERFORM public.create_whatsapp_order('idem-optional-0034', '50000000-0000-0000-0000-000000000001', '{"phone":"47911112222"}',
    '[{"productId":"30000000-0000-0000-0000-000000000001","variantId":"40000000-0000-0000-0000-000000000002","quantity":1}]', NULL);
  PERFORM public.create_whatsapp_order('idem-optional-0035', '50000000-0000-0000-0000-000000000001', '{"phone":"47911112222"}',
    '[{"productId":"30000000-0000-0000-0000-000000000001","variantId":"40000000-0000-0000-0000-000000000002","quantity":1}]', NULL);
END $$;
COMMIT;
DO $$
DECLARE c public.customer_contacts;
BEGIN
  SELECT * INTO c FROM public.customer_contacts WHERE cpf = '39053344705';
  ASSERT c.whatsapp_orders_count = 4 AND c.name = 'Ana Costa' AND c.phone = '4799999999', 'missing fields preserve contact details';
  ASSERT (SELECT count(*) FROM public.customer_contacts WHERE phone = '47911112222') = 2, 'shared phone does not merge unknown people';
END $$;

-- Signed-in orders retain ownership even when every form field is empty, and use the known account
-- to retain the contact association. No account information is silently copied into the order.
BEGIN;
SET LOCAL role authenticated;
SET LOCAL request.jwt.claims = '{"role":"authenticated","sub":"00000000-0000-0000-0000-0000000000c1"}';
SET LOCAL request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000c1';
DO $$
DECLARE o jsonb;
BEGIN
  o := public.create_whatsapp_order('idem-optional-0036', '50000000-0000-0000-0000-000000000001', '{}',
    '[{"productId":"30000000-0000-0000-0000-000000000001","variantId":"40000000-0000-0000-0000-000000000002","quantity":1}]', NULL);
  ASSERT o->>'customer_id' = '00000000-0000-0000-0000-0000000000c1', 'anonymous form keeps signed-in ownership';
  ASSERT o->>'customer_email' IS NULL AND o->>'contact_id' IS NOT NULL, 'account links contact without inventing submitted data';
  ASSERT EXISTS (SELECT 1 FROM public.whatsapp_orders WHERE id = (o->>'id')::uuid), 'customer reads own optional order';
END $$;
COMMIT;

-- The outbound message and destination are a server snapshot, never cart-supplied data.
BEGIN;
UPDATE public.store_settings SET value = '"Loja de Teste"' WHERE key = 'store_name';
UPDATE public.store_settings SET value = '{"enabled":true,"greeting":"Olá do banco"}' WHERE key = 'whatsapp_order';
UPDATE public.whatsapp_channels SET phone_number = '5547999658995', active = true
 WHERE id = '50000000-0000-0000-0000-000000000001';
UPDATE public.product_variants SET price_cents = 17700
 WHERE id = '40000000-0000-0000-0000-000000000002';
UPDATE public.products SET name = 'Produto atualizado no banco'
 WHERE id = '30000000-0000-0000-0000-000000000001';
INSERT INTO public.coupons (code, name, discount_type, discount_percentage, active, sales_channel)
VALUES ('SNAPSHOT10', 'Snapshot', 'percentage', 10, true, 'whatsapp');
SET LOCAL role anon;
DO $$
DECLARE o jsonb;
BEGIN
  o := public.create_whatsapp_order('idem-snapshot-0001', '50000000-0000-0000-0000-000000000001', '{}',
    '[{"productId":"30000000-0000-0000-0000-000000000001","variantId":"40000000-0000-0000-0000-000000000002","quantity":1,"unitPriceInCents":1,"name":"Produto local"}]', 'SNAPSHOT10');
  ASSERT o->'message_context'->>'store_name' = 'Loja de Teste', 'message store name comes from database';
  ASSERT o->'message_context'->>'greeting' = 'Olá do banco', 'message greeting comes from database';
  ASSERT o->'message_context'->>'phone_number' = '5547999658995', 'destination phone comes from selected channel';
  ASSERT (o->>'subtotal_cents')::bigint = 17700, 'current backend price overrides any client price';
  ASSERT (o->>'discount_cents')::bigint = 1770 AND (o->>'estimated_total_cents')::bigint = 15930, 'backend totals include validated coupon';
  ASSERT o->'whatsapp_order_items'->0->>'product_name' = 'Produto atualizado no banco', 'backend item name overrides local snapshot';
  PERFORM set_config('test.snapshot_order', o::text, true);
END $$;
RESET ROLE;
UPDATE public.store_settings SET value = '"Outro nome"' WHERE key = 'store_name';
UPDATE public.store_settings SET value = '{"enabled":true,"greeting":"Outra mensagem"}' WHERE key = 'whatsapp_order';
UPDATE public.whatsapp_channels SET phone_number = '5547999658111' WHERE id = '50000000-0000-0000-0000-000000000001';
UPDATE public.product_variants SET price_cents = 19900 WHERE id = '40000000-0000-0000-0000-000000000002';
SET LOCAL role anon;
DO $$
DECLARE replay jsonb;
BEGIN
  replay := public.create_whatsapp_order('idem-snapshot-0001', '50000000-0000-0000-0000-000000000001', '{}',
    '[{"productId":"30000000-0000-0000-0000-000000000001","variantId":"40000000-0000-0000-0000-000000000002","quantity":1}]', 'SNAPSHOT10');
  ASSERT (replay #- '{message_context,phone_number}') = (current_setting('test.snapshot_order')::jsonb #- '{message_context,phone_number}'),
    'idempotent retry preserves order, financial data, names and historical greeting';
  ASSERT replay->'message_context'->>'phone_number' = '5547999658111', 'retry uses the current trusted channel phone';
END $$;
RESET ROLE;
DO $$
BEGIN
  ASSERT private.whatsapp_order_json((current_setting('test.snapshot_order')::jsonb->>'id')::uuid)
      = current_setting('test.snapshot_order')::jsonb,
    'retry does not write or replace the stored audit snapshot';
END $$;
UPDATE public.whatsapp_channels SET active = false WHERE id = '50000000-0000-0000-0000-000000000001';
SET LOCAL role anon;
SELECT pg_temp.expect_error(
  $$SELECT public.create_whatsapp_order('idem-snapshot-0001', '50000000-0000-0000-0000-000000000001', '{}', '[]', NULL)$$,
  'VALIDATION_FAILED', 'A compra pelo WhatsApp está indisponível.'
);
RESET ROLE;
UPDATE public.whatsapp_channels SET active = true WHERE id = '50000000-0000-0000-0000-000000000001';
UPDATE public.store_settings SET value = '{"enabled":false}' WHERE key = 'whatsapp_order';
SET LOCAL role anon;
SELECT pg_temp.expect_error(
  $$SELECT public.create_whatsapp_order('idem-snapshot-0001', '50000000-0000-0000-0000-000000000001', '{}', '[]', NULL)$$,
  'VALIDATION_FAILED', 'A compra pelo WhatsApp está indisponível.'
);
RESET ROLE;
DO $$
BEGIN
  ASSERT private.whatsapp_order_json((current_setting('test.snapshot_order')::jsonb->>'id')::uuid)
      = current_setting('test.snapshot_order')::jsonb,
    'rejected retries do not change the stored order';
END $$;
UPDATE public.store_settings SET value = '{"enabled":true}' WHERE key = 'whatsapp_order';
DELETE FROM public.store_settings WHERE key = 'store_name';
SET LOCAL role anon;
SELECT pg_temp.expect_error(
  $$SELECT public.create_whatsapp_order('idem-snapshot-bad-settings', '50000000-0000-0000-0000-000000000001', '{}',
    '[{"productId":"30000000-0000-0000-0000-000000000001","variantId":"40000000-0000-0000-0000-000000000002","quantity":1}]', NULL)$$,
  'INVALID_RESPONSE', 'A configuração da loja está incompleta. Tente novamente mais tarde.'
);
ROLLBACK;

-- Uma variante pode aparecer em linhas distintas, inclusive como padrão (null) e explícita.
-- A disponibilidade precisa considerar a soma de todas essas linhas antes de gravar o pedido.
BEGIN;
UPDATE public.products SET name = 'Produto teste agregação', active = true
 WHERE id = '30000000-0000-0000-0000-000000000001';
UPDATE public.product_variants SET price_cents = 15000, active = true
 WHERE id = '40000000-0000-0000-0000-000000000001';
UPDATE public.product_variants SET price_cents = 16000, active = true
 WHERE id = '40000000-0000-0000-0000-000000000002';
UPDATE public.inventory SET on_hand = 5, reserved = 0
 WHERE variant_id = '40000000-0000-0000-0000-000000000001';
SELECT set_config('test.sequence_before_aggregate', last_value::text, true)
  FROM public.whatsapp_order_number_seq;
SET LOCAL role anon;
SELECT pg_temp.expect_error(
  $$SELECT public.create_whatsapp_order('idem-aggregate-explicit', '50000000-0000-0000-0000-000000000001', '{}',
    '[{"productId":"30000000-0000-0000-0000-000000000001","variantId":"40000000-0000-0000-0000-000000000001","quantity":3},
      {"productId":"30000000-0000-0000-0000-000000000001","variantId":"40000000-0000-0000-0000-000000000001","quantity":3}]', NULL)$$,
  'INSUFFICIENT_STOCK', 'Estoque insuficiente para Produto teste agregação. Disponível: 5.'
);
SELECT pg_temp.expect_error(
  $$SELECT public.create_whatsapp_order('idem-aggregate-default', '50000000-0000-0000-0000-000000000001', '{}',
    '[{"productId":"30000000-0000-0000-0000-000000000001","variantId":null,"quantity":3},
      {"productId":"30000000-0000-0000-0000-000000000001","variantId":"40000000-0000-0000-0000-000000000001","quantity":3}]', NULL)$$,
  'INSUFFICIENT_STOCK', 'Estoque insuficiente para Produto teste agregação. Disponível: 5.'
);
RESET ROLE;
DO $$
BEGIN
  ASSERT (SELECT last_value::text FROM public.whatsapp_order_number_seq) = current_setting('test.sequence_before_aggregate'),
    'aggregate rejection does not consume an order number';
  ASSERT NOT EXISTS (SELECT 1 FROM public.whatsapp_orders WHERE idempotency_key IN ('idem-aggregate-explicit', 'idem-aggregate-default')),
    'aggregate rejection persists no order';
END $$;
SET LOCAL role anon;
DO $$
DECLARE o jsonb;
BEGIN
  o := public.create_whatsapp_order('idem-aggregate-valid', '50000000-0000-0000-0000-000000000001', '{}',
    '[{"productId":"30000000-0000-0000-0000-000000000001","variantId":null,"quantity":2},
      {"productId":"30000000-0000-0000-0000-000000000001","variantId":"40000000-0000-0000-0000-000000000001","quantity":3}]', NULL);
  ASSERT jsonb_array_length(o->'whatsapp_order_items') = 2 AND (o->>'subtotal_cents')::bigint = 75000,
    'duplicate variant lines remain valid when their sum fits stock';
END $$;
ROLLBACK;

SELECT 'ALL WHATSAPP ORDER TESTS PASSED' AS result;
