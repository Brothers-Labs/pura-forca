-- Customer contacts collected from WhatsApp orders, customer access to their own WhatsApp orders
-- and the admin listing of storefront accounts.
-- Status: PROPOSED. Not applied to the remote project; requires review and explicit authorization
-- before `supabase db push`. Depends on 20261216000000_whatsapp_orders.sql.
--
-- Every WhatsApp order registers (or refreshes) the contact of the person who placed it, keyed by
-- CPF: the document is validated by the storefront and the database, while e-mail and phone are the
-- latest ones informed. The registration happens in a BEFORE INSERT trigger, so
-- `create_whatsapp_order` (and any other insertion path) records the contact in the same
-- transaction as the order, and an idempotent retry, which inserts nothing, does not count twice.

-- 1. Contacts ------------------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS "public"."customer_contacts" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "cpf" "text" NOT NULL,
    "name" "text" NOT NULL,
    "email" "text" NOT NULL,
    "phone" "text" NOT NULL,
    -- The storefront account that last ordered with this CPF while signed in, if any.
    "customer_id" "uuid",
    "whatsapp_orders_count" integer DEFAULT 0 NOT NULL,
    "last_whatsapp_order_at" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "customer_contacts_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "customer_contacts_cpf_key" UNIQUE ("cpf"),
    CONSTRAINT "customer_contacts_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "public"."profiles"("id") ON DELETE SET NULL,
    CONSTRAINT "customer_contacts_cpf_check" CHECK (("cpf" ~ '^[0-9]{11}$')),
    CONSTRAINT "customer_contacts_name_check" CHECK (("char_length"("btrim"("name")) BETWEEN 3 AND 120)),
    CONSTRAINT "customer_contacts_email_check" CHECK ((("char_length"("email") <= 254) AND ("email" ~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'))),
    CONSTRAINT "customer_contacts_phone_check" CHECK (("phone" ~ '^[0-9]{10,11}$')),
    CONSTRAINT "customer_contacts_whatsapp_orders_count_check" CHECK (("whatsapp_orders_count" >= 0))
);

ALTER TABLE "public"."customer_contacts" OWNER TO "postgres";

COMMENT ON TABLE "public"."customer_contacts" IS 'People who placed WhatsApp orders, keyed by CPF, with their latest contact details.';

CREATE INDEX "idx_customer_contacts_email" ON "public"."customer_contacts" USING "btree" ("email");
CREATE INDEX "idx_customer_contacts_customer_id" ON "public"."customer_contacts" USING "btree" ("customer_id");

CREATE OR REPLACE TRIGGER "pura_forca_touch_updated_at"
  BEFORE UPDATE ON "public"."customer_contacts"
  FOR EACH ROW EXECUTE FUNCTION "private"."touch_updated_at"();

ALTER TABLE "public"."whatsapp_orders"
  ADD COLUMN IF NOT EXISTS "contact_id" "uuid"
  CONSTRAINT "whatsapp_orders_contact_id_fkey" REFERENCES "public"."customer_contacts"("id") ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS "idx_whatsapp_orders_contact_id" ON "public"."whatsapp_orders" USING "btree" ("contact_id");
CREATE INDEX IF NOT EXISTS "idx_whatsapp_orders_customer_id" ON "public"."whatsapp_orders" USING "btree" ("customer_id", "created_at" DESC);

-- 2. Orders placed before this migration --------------------------------------------------------

INSERT INTO "public"."customer_contacts" (
    "cpf", "name", "email", "phone", "customer_id", "whatsapp_orders_count", "last_whatsapp_order_at", "created_at"
)
SELECT DISTINCT ON (o.customer_cpf)
       o.customer_cpf,
       o.customer_name,
       o.customer_email,
       o.customer_phone,
       (SELECT linked.customer_id
          FROM public.whatsapp_orders linked
         WHERE linked.customer_cpf = o.customer_cpf AND linked.customer_id IS NOT NULL
         ORDER BY linked.created_at DESC
         LIMIT 1),
       count(*) OVER (PARTITION BY o.customer_cpf),
       max(o.created_at) OVER (PARTITION BY o.customer_cpf),
       min(o.created_at) OVER (PARTITION BY o.customer_cpf)
  FROM public.whatsapp_orders o
 ORDER BY o.customer_cpf, o.created_at DESC
ON CONFLICT ("cpf") DO NOTHING;

UPDATE "public"."whatsapp_orders" o
   SET "contact_id" = c.id
  FROM "public"."customer_contacts" c
 WHERE c.cpf = o.customer_cpf AND o.contact_id IS NULL;

-- 3. Registration --------------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION "private"."register_whatsapp_order_contact"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" TO ''
    AS $$
BEGIN
    INSERT INTO public.customer_contacts AS contact (
        cpf, name, email, phone, customer_id, whatsapp_orders_count, last_whatsapp_order_at
    ) VALUES (
        NEW.customer_cpf, NEW.customer_name, NEW.customer_email, NEW.customer_phone, NEW.customer_id, 1, NEW.created_at
    )
    ON CONFLICT (cpf) DO UPDATE
       SET name = EXCLUDED.name,
           email = EXCLUDED.email,
           phone = EXCLUDED.phone,
           -- An order placed as a visitor keeps the account linked by an earlier signed-in order.
           customer_id = coalesce(EXCLUDED.customer_id, contact.customer_id),
           whatsapp_orders_count = contact.whatsapp_orders_count + 1,
           last_whatsapp_order_at = EXCLUDED.last_whatsapp_order_at
    RETURNING contact.id INTO NEW.contact_id;
    RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION "private"."register_whatsapp_order_contact"() FROM PUBLIC;

CREATE OR REPLACE TRIGGER "pura_forca_register_contact"
  BEFORE INSERT ON "public"."whatsapp_orders"
  FOR EACH ROW EXECUTE FUNCTION "private"."register_whatsapp_order_contact"();

-- 4. Access --------------------------------------------------------------------------------------
-- Contacts hold personal data (CPF, e-mail, phone): admins only. Customers read the WhatsApp
-- orders placed while signed in to their account, never those of a matching e-mail or CPF, since
-- neither proves who typed them.

ALTER TABLE "public"."customer_contacts" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "admin_read" ON "public"."customer_contacts"
  FOR SELECT TO "authenticated"
  USING ("private"."is_admin"());

REVOKE ALL ON TABLE "public"."customer_contacts" FROM "anon", "authenticated";
GRANT SELECT ON TABLE "public"."customer_contacts" TO "authenticated";
GRANT ALL ON TABLE "public"."customer_contacts" TO "service_role";

CREATE POLICY "owner_read" ON "public"."whatsapp_orders"
  FOR SELECT TO "authenticated"
  USING (("customer_id" = "auth"."uid"()));

CREATE POLICY "owner_read" ON "public"."whatsapp_order_items"
  FOR SELECT TO "authenticated"
  USING ((EXISTS ( SELECT 1
     FROM "public"."whatsapp_orders" o
    WHERE (("o"."id" = "whatsapp_order_items"."whatsapp_order_id") AND ("o"."customer_id" = "auth"."uid"())))));

-- 5. Admin: storefront accounts ------------------------------------------------------------------
-- The e-mail of an account lives in auth.users, which the API does not expose; admins list the
-- accounts through this function instead.

CREATE OR REPLACE FUNCTION "public"."list_customer_accounts"() RETURNS TABLE (
    "id" "uuid",
    "email" "text",
    "full_name" "text",
    "phone" "text",
    "roles" "text"[],
    "partner_id" "uuid",
    "user_metadata" "jsonb",
    "created_at" timestamp with time zone
)
    LANGUAGE "plpgsql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
BEGIN
    IF NOT private.is_admin() THEN
        PERFORM private.raise_domain_error('FORBIDDEN', 'Você não tem permissão para acessar este conteúdo.');
    END IF;
    RETURN QUERY
    SELECT p.id,
           u.email::text,
           p.full_name,
           p.phone,
           coalesce(
               (SELECT array_agg(r.role ORDER BY r.role) FROM public.user_roles r WHERE r.user_id = p.id),
               ARRAY[]::text[]
           ),
           (SELECT m.partner_id FROM public.partner_members m
             WHERE m.user_id = p.id AND m.active
             ORDER BY m.partner_id
             LIMIT 1),
           coalesce(u.raw_user_meta_data, '{}'::jsonb),
           p.created_at
      FROM public.profiles p
      JOIN auth.users u ON u.id = p.id
     ORDER BY p.created_at DESC;
END;
$$;

-- Supabase grants EXECUTE on new public functions to anon by default; visitors get none.
REVOKE ALL ON FUNCTION "public"."list_customer_accounts"() FROM PUBLIC, "anon";
GRANT EXECUTE ON FUNCTION "public"."list_customer_accounts"() TO "authenticated", "service_role";
