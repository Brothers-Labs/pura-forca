-- Storefront access gaps found in the RLS review (docs/SUPABASE_INTEGRATION.md, section "Revisão de RLS").
-- Status: PROPOSED. Not applied to the remote project; requires review and explicit authorization
-- before `supabase db push`.

-- 1. Visitors could not read stock (no grant, admin-only policy), so every product rendered as
--    out of stock. Exposes only rows of active variants that belong to active products.
GRANT SELECT ON TABLE "public"."inventory" TO "anon";

CREATE POLICY "inventory_public_read" ON "public"."inventory"
  FOR SELECT TO "anon", "authenticated"
  USING (
    EXISTS (
      SELECT 1
      FROM "public"."product_variants" "v"
      JOIN "public"."products" "p" ON "p"."id" = "v"."product_id"
      WHERE "v"."id" = "inventory"."variant_id"
        AND "v"."active" = TRUE
        AND "p"."active" = TRUE
    )
  );

-- 2. The newsletter form had neither grant nor insert policy. The column-level grant keeps
--    status, user_id and confirmation dates server-controlled (double opt-in is confirmed by
--    the backend), so a visitor can only submit an e-mail and its consent metadata.
GRANT INSERT ("email", "source", "consent_version", "consent_at")
  ON TABLE "public"."newsletter_subscriptions" TO "anon", "authenticated";

CREATE POLICY "newsletter_public_subscribe" ON "public"."newsletter_subscriptions"
  FOR INSERT TO "anon", "authenticated"
  WITH CHECK (
    char_length("email") <= 254
    AND "email" ~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'
  );
