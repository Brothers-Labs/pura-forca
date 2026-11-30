-- Ordering through WhatsApp: sales numbers managed by the admin and read by the storefront.
-- Status: PROPOSED. Not applied to the remote project; requires review and explicit authorization
-- before `supabase db push`. Initial data (first number and cart highlights) lives in
-- supabase/seeds/whatsapp_order.sql.

CREATE TABLE IF NOT EXISTS "public"."whatsapp_channels" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "label" "text" NOT NULL,
    "phone_number" "text" NOT NULL,
    "active" boolean DEFAULT false NOT NULL,
    "position" integer DEFAULT 1 NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "whatsapp_channels_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "whatsapp_channels_phone_number_key" UNIQUE ("phone_number"),
    CONSTRAINT "whatsapp_channels_label_check" CHECK (("char_length"("btrim"("label")) BETWEEN 1 AND 60)),
    -- wa.me format: country code + area code + subscriber, digits only (e.g. 5547999658995).
    CONSTRAINT "whatsapp_channels_phone_number_check" CHECK (("phone_number" ~ '^[1-9][0-9]{11,14}$')),
    CONSTRAINT "whatsapp_channels_position_check" CHECK (("position" >= 1))
);

ALTER TABLE "public"."whatsapp_channels" OWNER TO "postgres";

COMMENT ON TABLE "public"."whatsapp_channels" IS 'Sales numbers that receive orders sent from the cart through WhatsApp.';

CREATE INDEX "idx_whatsapp_channels_active_position"
  ON "public"."whatsapp_channels" USING "btree" ("active", "position");

CREATE OR REPLACE TRIGGER "pura_forca_touch_updated_at"
  BEFORE UPDATE ON "public"."whatsapp_channels"
  FOR EACH ROW EXECUTE FUNCTION "private"."touch_updated_at"();

ALTER TABLE "public"."whatsapp_channels" ENABLE ROW LEVEL SECURITY;

-- Business numbers are public by nature, but only the active ones reach the storefront.
CREATE POLICY "whatsapp_channels_public_read" ON "public"."whatsapp_channels"
  FOR SELECT TO "anon", "authenticated"
  USING (("active" = true));

CREATE POLICY "admin_manage" ON "public"."whatsapp_channels"
  TO "authenticated"
  USING ("private"."is_admin"())
  WITH CHECK ("private"."is_admin"());

GRANT ALL ON TABLE "public"."whatsapp_channels" TO "service_role";
GRANT SELECT ON TABLE "public"."whatsapp_channels" TO "anon";
GRANT SELECT, INSERT, DELETE, UPDATE ON TABLE "public"."whatsapp_channels" TO "authenticated";
