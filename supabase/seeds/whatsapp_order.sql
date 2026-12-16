-- Initial configuration for ordering through WhatsApp.
-- Status: PROPOSED seed. Not applied; run only after
-- supabase/migrations/20261130000000_whatsapp_order_channels.sql and with explicit authorization.
-- Existing rows are never overwritten, so values edited in the admin survive a re-run.
INSERT INTO "public"."whatsapp_channels" ("label", "phone_number", "active", "position") VALUES
  ('Equipe de vendas', '5547999658995', true, 1)
ON CONFLICT ("phone_number") DO NOTHING;

INSERT INTO "public"."store_settings" ("key", "value", "is_public", "description") VALUES
  ('whatsapp_order', '{"enabled":true,"greeting":"Olá! Você está no canal exclusivo da Pura Força Suplementos. Tabela de preço especial para amigos!","paymentMethods":["Pix","Pix parcelado (até 3x)","Link de pagamento"]}'::jsonb, true, 'Ordering through WhatsApp: cart button visibility, message greeting and payment methods.')
ON CONFLICT ("key") DO NOTHING;
