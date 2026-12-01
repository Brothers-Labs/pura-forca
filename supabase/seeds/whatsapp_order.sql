-- Initial configuration for ordering through WhatsApp.
-- Status: PROPOSED seed. Not applied; run only after
-- supabase/migrations/20261130000000_whatsapp_order_channels.sql and with explicit authorization.
-- Existing rows are never overwritten, so values edited in the admin survive a re-run.
INSERT INTO "public"."whatsapp_channels" ("label", "phone_number", "active", "position") VALUES
  ('Equipe de vendas', '5547999658995', true, 1)
ON CONFLICT ("phone_number") DO NOTHING;

INSERT INTO "public"."store_settings" ("key", "value", "is_public", "description") VALUES
  ('whatsapp_order', '{"enabled":true,"highlights":{"discount":"Desconto exclusivo para pedidos feitos pelo WhatsApp","delivery":"Facilidade na entrega: combine com a equipe a melhor forma de receber","specialConditions":"Condições especiais de pagamento para o seu pedido"}}'::jsonb, true, 'Ordering through WhatsApp: cart panel visibility and highlights.')
ON CONFLICT ("key") DO NOTHING;
