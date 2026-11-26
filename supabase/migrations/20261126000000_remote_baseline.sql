


SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;


CREATE SCHEMA IF NOT EXISTS "private";


ALTER SCHEMA "private" OWNER TO "postgres";


CREATE SCHEMA IF NOT EXISTS "public";


ALTER SCHEMA "public" OWNER TO "pg_database_owner";


COMMENT ON SCHEMA "public" IS 'standard public schema';



CREATE OR REPLACE FUNCTION "private"."is_admin"() RETURNS boolean
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.user_roles
        WHERE user_id = auth.uid()
        AND role = 'admin'
    );
$$;


ALTER FUNCTION "private"."is_admin"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."is_partner_member"("p_partner_id" "uuid") RETURNS boolean
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.partner_members pm
        WHERE pm.partner_id = p_partner_id
        AND pm.user_id = auth.uid()
        AND pm.active = TRUE
    );
$$;


ALTER FUNCTION "private"."is_partner_member"("p_partner_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."new_profile"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
BEGIN
    INSERT INTO public.profiles (id)
    VALUES (NEW.id)
    ON CONFLICT DO NOTHING;

    INSERT INTO public.user_roles (user_id, role)
    VALUES (NEW.id, 'customer')
    ON CONFLICT DO NOTHING;

    RETURN NEW;
END;
$$;


ALTER FUNCTION "private"."new_profile"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."prevent_ledger_change"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" TO ''
    AS $$
BEGIN
    RAISE EXCEPTION
        'Movimentações financeiras não podem ser alteradas ou excluídas. Registre uma movimentação de ajuste.';
END;
$$;


ALTER FUNCTION "private"."prevent_ledger_change"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."touch_updated_at"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" TO ''
    AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;


ALTER FUNCTION "private"."touch_updated_at"() OWNER TO "postgres";

SET default_tablespace = '';

SET default_table_access_method = "heap";


CREATE TABLE IF NOT EXISTS "public"."addresses" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "user_id" "uuid" NOT NULL,
    "label" "text" DEFAULT 'Casa'::"text" NOT NULL,
    "recipient_name" "text" NOT NULL,
    "postal_code" "text" NOT NULL,
    "street" "text" NOT NULL,
    "number" "text" NOT NULL,
    "complement" "text",
    "neighborhood" "text" NOT NULL,
    "city" "text" NOT NULL,
    "state" character(2) NOT NULL,
    "country" character(2) DEFAULT 'BR'::"bpchar" NOT NULL,
    "is_default" boolean DEFAULT false NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "addresses_postal_code_check" CHECK (("postal_code" ~ '^[0-9]{8}$'::"text"))
);


ALTER TABLE "public"."addresses" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."audit_logs" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "actor_id" "uuid",
    "action" "text" NOT NULL,
    "entity_type" "text" NOT NULL,
    "entity_id" "text",
    "old_values" "jsonb",
    "new_values" "jsonb",
    "request_id" "text",
    "metadata" "jsonb" DEFAULT '{}'::"jsonb" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."audit_logs" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."banners" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "name" "text" NOT NULL,
    "title" "text",
    "subtitle" "text",
    "desktop_image_url" "text" NOT NULL,
    "mobile_image_url" "text",
    "button_label" "text",
    "action_type" "text" DEFAULT 'none'::"text" NOT NULL,
    "action_target" "text",
    "placement" "text" DEFAULT 'home_hero'::"text" NOT NULL,
    "position" integer DEFAULT 0 NOT NULL,
    "active" boolean DEFAULT false NOT NULL,
    "starts_at" timestamp with time zone,
    "expires_at" timestamp with time zone,
    "settings" "jsonb" DEFAULT '{}'::"jsonb" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "banners_action_type_check" CHECK (("action_type" = ANY (ARRAY['none'::"text", 'product'::"text", 'category'::"text", 'brand'::"text", 'internal_url'::"text", 'external_url'::"text"]))),
    CONSTRAINT "banners_check" CHECK ((("expires_at" IS NULL) OR ("starts_at" IS NULL) OR ("expires_at" > "starts_at")))
);


ALTER TABLE "public"."banners" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."brands" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "manufacturer_id" "uuid",
    "name" "text" NOT NULL,
    "slug" "text" NOT NULL,
    "logo_url" "text",
    "active" boolean DEFAULT false NOT NULL
);


ALTER TABLE "public"."brands" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."cart_items" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "cart_id" "uuid" NOT NULL,
    "variant_id" "uuid" NOT NULL,
    "quantity" integer DEFAULT 1 NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "cart_items_quantity_check" CHECK ((("quantity" >= 1) AND ("quantity" <= 999)))
);


ALTER TABLE "public"."cart_items" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."carts" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "user_id" "uuid" NOT NULL,
    "status" "text" DEFAULT 'active'::"text" NOT NULL,
    "coupon_code" "text",
    "currency" character(3) DEFAULT 'BRL'::"bpchar" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "carts_status_check" CHECK (("status" = ANY (ARRAY['active'::"text", 'converted'::"text", 'abandoned'::"text", 'expired'::"text"])))
);


ALTER TABLE "public"."carts" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."categories" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "parent_id" "uuid",
    "slug" "text" NOT NULL,
    "name" "text" NOT NULL,
    "description" "text",
    "image_url" "text",
    "active" boolean DEFAULT false NOT NULL,
    "position" integer DEFAULT 0 NOT NULL
);


ALTER TABLE "public"."categories" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."coupon_brands" (
    "coupon_id" "uuid" NOT NULL,
    "brand_id" "uuid" NOT NULL
);


ALTER TABLE "public"."coupon_brands" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."coupon_categories" (
    "coupon_id" "uuid" NOT NULL,
    "category_id" "uuid" NOT NULL
);


ALTER TABLE "public"."coupon_categories" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."coupon_products" (
    "coupon_id" "uuid" NOT NULL,
    "product_id" "uuid" NOT NULL
);


ALTER TABLE "public"."coupon_products" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."coupon_usages" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "coupon_id" "uuid" NOT NULL,
    "customer_id" "uuid" NOT NULL,
    "order_id" "uuid" NOT NULL,
    "discount_cents" bigint DEFAULT 0 NOT NULL,
    "status" "text" DEFAULT 'reserved'::"text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "coupon_usages_discount_cents_check" CHECK (("discount_cents" >= 0)),
    CONSTRAINT "coupon_usages_status_check" CHECK (("status" = ANY (ARRAY['reserved'::"text", 'confirmed'::"text", 'reversed'::"text"])))
);


ALTER TABLE "public"."coupon_usages" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."coupons" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "partner_id" "uuid",
    "code" "text" NOT NULL,
    "name" "text" NOT NULL,
    "description" "text",
    "discount_type" "text" NOT NULL,
    "discount_percentage" numeric(5,2) DEFAULT 0 NOT NULL,
    "discount_cents" bigint DEFAULT 0 NOT NULL,
    "minimum_order_cents" bigint DEFAULT 0 NOT NULL,
    "maximum_discount_cents" bigint,
    "usage_limit" integer,
    "usage_limit_per_customer" integer,
    "first_purchase_only" boolean DEFAULT false NOT NULL,
    "stackable" boolean DEFAULT false NOT NULL,
    "active" boolean DEFAULT false NOT NULL,
    "starts_at" timestamp with time zone,
    "expires_at" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "coupons_check" CHECK ((("expires_at" IS NULL) OR ("starts_at" IS NULL) OR ("expires_at" > "starts_at"))),
    CONSTRAINT "coupons_check1" CHECK (((("discount_type" = 'percentage'::"text") AND ("discount_percentage" > (0)::numeric) AND ("discount_cents" = 0)) OR (("discount_type" = 'fixed'::"text") AND ("discount_cents" > 0) AND ("discount_percentage" = (0)::numeric)) OR (("discount_type" = ANY (ARRAY['free_shipping'::"text", 'none'::"text"])) AND ("discount_percentage" = (0)::numeric) AND ("discount_cents" = 0)))),
    CONSTRAINT "coupons_code_check" CHECK (("code" = "upper"("btrim"("code")))),
    CONSTRAINT "coupons_code_check1" CHECK ((("length"("code") >= 3) AND ("length"("code") <= 50))),
    CONSTRAINT "coupons_discount_cents_check" CHECK (("discount_cents" >= 0)),
    CONSTRAINT "coupons_discount_percentage_check" CHECK ((("discount_percentage" >= (0)::numeric) AND ("discount_percentage" <= (100)::numeric))),
    CONSTRAINT "coupons_discount_type_check" CHECK (("discount_type" = ANY (ARRAY['percentage'::"text", 'fixed'::"text", 'free_shipping'::"text", 'none'::"text"]))),
    CONSTRAINT "coupons_maximum_discount_cents_check" CHECK (("maximum_discount_cents" > 0)),
    CONSTRAINT "coupons_minimum_order_cents_check" CHECK (("minimum_order_cents" >= 0)),
    CONSTRAINT "coupons_usage_limit_check" CHECK (("usage_limit" > 0)),
    CONSTRAINT "coupons_usage_limit_per_customer_check" CHECK (("usage_limit_per_customer" > 0))
);


ALTER TABLE "public"."coupons" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."favorites" (
    "user_id" "uuid" NOT NULL,
    "product_id" "uuid" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."favorites" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."home_sections" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "section_key" "text" NOT NULL,
    "title" "text",
    "subtitle" "text",
    "section_type" "text" NOT NULL,
    "position" integer DEFAULT 0 NOT NULL,
    "active" boolean DEFAULT true NOT NULL,
    "settings" "jsonb" DEFAULT '{}'::"jsonb" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "home_sections_section_type_check" CHECK (("section_type" = ANY (ARRAY['hero'::"text", 'benefits'::"text", 'banners'::"text", 'product_carousel'::"text", 'product_grid'::"text", 'categories'::"text", 'brands'::"text", 'partners'::"text", 'newsletter'::"text", 'institutional'::"text", 'custom'::"text"])))
);


ALTER TABLE "public"."home_sections" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."institutional_pages" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "slug" "text" NOT NULL,
    "title" "text" NOT NULL,
    "content" "text" NOT NULL,
    "content_format" "text" DEFAULT 'markdown'::"text" NOT NULL,
    "seo_title" "text",
    "seo_description" "text",
    "active" boolean DEFAULT false NOT NULL,
    "published_at" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "institutional_pages_content_format_check" CHECK (("content_format" = ANY (ARRAY['markdown'::"text", 'plain_text'::"text"])))
);


ALTER TABLE "public"."institutional_pages" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."inventory" (
    "variant_id" "uuid" NOT NULL,
    "on_hand" integer DEFAULT 0 NOT NULL,
    "reserved" integer DEFAULT 0 NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "inventory_check" CHECK ((("reserved" >= 0) AND ("reserved" <= "on_hand"))),
    CONSTRAINT "inventory_on_hand_check" CHECK (("on_hand" >= 0))
);


ALTER TABLE "public"."inventory" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."inventory_batches" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "variant_id" "uuid" NOT NULL,
    "lot_code" "text" NOT NULL,
    "expires_on" "date",
    "quantity" integer DEFAULT 0 NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "inventory_batches_quantity_check" CHECK (("quantity" >= 0))
);


ALTER TABLE "public"."inventory_batches" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."inventory_movements" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "variant_id" "uuid" NOT NULL,
    "batch_id" "uuid",
    "quantity_delta" integer NOT NULL,
    "reason" "text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "inventory_movements_quantity_delta_check" CHECK (("quantity_delta" <> 0))
);


ALTER TABLE "public"."inventory_movements" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."manufacturers" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "name" "text" NOT NULL,
    "website_url" "text",
    "active" boolean DEFAULT false NOT NULL
);


ALTER TABLE "public"."manufacturers" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."newsletter_subscriptions" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "email" "text" NOT NULL,
    "user_id" "uuid",
    "status" "text" DEFAULT 'pending'::"text" NOT NULL,
    "source" "text",
    "consent_version" "text",
    "consent_at" timestamp with time zone,
    "confirmed_at" timestamp with time zone,
    "unsubscribed_at" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "newsletter_subscriptions_status_check" CHECK (("status" = ANY (ARRAY['pending'::"text", 'subscribed'::"text", 'unsubscribed'::"text", 'blocked'::"text"])))
);


ALTER TABLE "public"."newsletter_subscriptions" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."order_addresses" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "order_id" "uuid" NOT NULL,
    "address_type" "text" DEFAULT 'shipping'::"text" NOT NULL,
    "recipient_name" "text" NOT NULL,
    "postal_code" "text" NOT NULL,
    "street" "text" NOT NULL,
    "number" "text" NOT NULL,
    "complement" "text",
    "neighborhood" "text" NOT NULL,
    "city" "text" NOT NULL,
    "state" character(2) NOT NULL,
    "country" character(2) DEFAULT 'BR'::"bpchar" NOT NULL,
    CONSTRAINT "order_addresses_address_type_check" CHECK (("address_type" = ANY (ARRAY['shipping'::"text", 'billing'::"text"])))
);


ALTER TABLE "public"."order_addresses" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."order_items" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "order_id" "uuid" NOT NULL,
    "product_id" "uuid",
    "variant_id" "uuid",
    "product_name" "text" NOT NULL,
    "sku" "text" NOT NULL,
    "variant_name" "text",
    "image_url" "text",
    "quantity" integer NOT NULL,
    "unit_price_cents" bigint NOT NULL,
    "discount_cents" bigint DEFAULT 0 NOT NULL,
    "total_cents" bigint NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "order_items_check" CHECK (("total_cents" = (("quantity" * "unit_price_cents") - "discount_cents"))),
    CONSTRAINT "order_items_discount_cents_check" CHECK (("discount_cents" >= 0)),
    CONSTRAINT "order_items_quantity_check" CHECK (("quantity" > 0)),
    CONSTRAINT "order_items_total_cents_check" CHECK (("total_cents" >= 0)),
    CONSTRAINT "order_items_unit_price_cents_check" CHECK (("unit_price_cents" >= 0))
);


ALTER TABLE "public"."order_items" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."order_status_history" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "order_id" "uuid" NOT NULL,
    "previous_status" "text",
    "new_status" "text" NOT NULL,
    "changed_by" "uuid",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."order_status_history" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."orders" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "order_number" bigint NOT NULL,
    "customer_id" "uuid" NOT NULL,
    "cart_id" "uuid",
    "partner_id" "uuid",
    "coupon_id" "uuid",
    "coupon_code" "text",
    "status" "text" DEFAULT 'pending_payment'::"text" NOT NULL,
    "currency" character(3) DEFAULT 'BRL'::"bpchar" NOT NULL,
    "subtotal_cents" bigint NOT NULL,
    "discount_cents" bigint DEFAULT 0 NOT NULL,
    "shipping_cents" bigint DEFAULT 0 NOT NULL,
    "total_cents" bigint NOT NULL,
    "customer_notes" "text",
    "idempotency_key" "text" NOT NULL,
    "paid_at" timestamp with time zone,
    "cancelled_at" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "orders_check" CHECK (("discount_cents" <= "subtotal_cents")),
    CONSTRAINT "orders_check1" CHECK (("total_cents" = (("subtotal_cents" - "discount_cents") + "shipping_cents"))),
    CONSTRAINT "orders_discount_cents_check" CHECK (("discount_cents" >= 0)),
    CONSTRAINT "orders_shipping_cents_check" CHECK (("shipping_cents" >= 0)),
    CONSTRAINT "orders_status_check" CHECK (("status" = ANY (ARRAY['pending_payment'::"text", 'paid'::"text", 'processing'::"text", 'shipped'::"text", 'delivered'::"text", 'cancelled'::"text", 'refunded'::"text"]))),
    CONSTRAINT "orders_subtotal_cents_check" CHECK (("subtotal_cents" >= 0)),
    CONSTRAINT "orders_total_cents_check" CHECK (("total_cents" >= 0))
);


ALTER TABLE "public"."orders" OWNER TO "postgres";


ALTER TABLE "public"."orders" ALTER COLUMN "order_number" ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME "public"."orders_order_number_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);



CREATE TABLE IF NOT EXISTS "public"."partner_benefit_configs" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "partner_id" "uuid" NOT NULL,
    "benefit_type" "text" NOT NULL,
    "commission_percentage" numeric(5,2) DEFAULT 0 NOT NULL,
    "discount_percentage" numeric(5,2) DEFAULT 0 NOT NULL,
    "credit_percentage" numeric(5,2) DEFAULT 0 NOT NULL,
    "active" boolean DEFAULT false NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "partner_benefit_configs_benefit_type_check" CHECK (("benefit_type" = ANY (ARRAY['commission'::"text", 'store_credit'::"text", 'customer_discount'::"text", 'hybrid'::"text"]))),
    CONSTRAINT "partner_benefit_configs_check" CHECK (((("commission_percentage" + "discount_percentage") + "credit_percentage") <= (100)::numeric)),
    CONSTRAINT "partner_benefit_configs_commission_percentage_check" CHECK ((("commission_percentage" >= (0)::numeric) AND ("commission_percentage" <= (100)::numeric))),
    CONSTRAINT "partner_benefit_configs_credit_percentage_check" CHECK ((("credit_percentage" >= (0)::numeric) AND ("credit_percentage" <= (100)::numeric))),
    CONSTRAINT "partner_benefit_configs_discount_percentage_check" CHECK ((("discount_percentage" >= (0)::numeric) AND ("discount_percentage" <= (100)::numeric)))
);


ALTER TABLE "public"."partner_benefit_configs" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."partner_benefit_requests" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "partner_id" "uuid" NOT NULL,
    "requested_by" "uuid" NOT NULL,
    "requested_type" "text" NOT NULL,
    "notes" "text",
    "status" "text" DEFAULT 'pending'::"text" NOT NULL,
    "reviewed_by" "uuid",
    "reviewed_at" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "partner_benefit_requests_requested_type_check" CHECK (("requested_type" = ANY (ARRAY['commission'::"text", 'store_credit'::"text", 'customer_discount'::"text", 'hybrid'::"text"]))),
    CONSTRAINT "partner_benefit_requests_status_check" CHECK (("status" = ANY (ARRAY['pending'::"text", 'approved'::"text", 'rejected'::"text", 'cancelled'::"text"])))
);


ALTER TABLE "public"."partner_benefit_requests" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."partner_commissions" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "partner_id" "uuid" NOT NULL,
    "wallet_id" "uuid" NOT NULL,
    "order_id" "uuid" NOT NULL,
    "coupon_id" "uuid",
    "benefit_config_id" "uuid",
    "commission_type" "text" NOT NULL,
    "calculation_base_cents" bigint NOT NULL,
    "percentage" numeric(5,2) NOT NULL,
    "amount_cents" bigint NOT NULL,
    "reversed_cents" bigint DEFAULT 0 NOT NULL,
    "status" "text" DEFAULT 'pending'::"text" NOT NULL,
    "rule_snapshot" "jsonb" DEFAULT '{}'::"jsonb" NOT NULL,
    "available_at" timestamp with time zone,
    "approved_at" timestamp with time zone,
    "reversed_at" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "partner_commissions_amount_cents_check" CHECK (("amount_cents" > 0)),
    CONSTRAINT "partner_commissions_calculation_base_cents_check" CHECK (("calculation_base_cents" >= 0)),
    CONSTRAINT "partner_commissions_check" CHECK ((("reversed_cents" >= 0) AND ("reversed_cents" <= "amount_cents"))),
    CONSTRAINT "partner_commissions_commission_type_check" CHECK (("commission_type" = ANY (ARRAY['cash_commission'::"text", 'store_credit'::"text"]))),
    CONSTRAINT "partner_commissions_percentage_check" CHECK ((("percentage" >= (0)::numeric) AND ("percentage" <= (100)::numeric))),
    CONSTRAINT "partner_commissions_status_check" CHECK (("status" = ANY (ARRAY['pending'::"text", 'approved'::"text", 'available'::"text", 'paid'::"text", 'partially_reversed'::"text", 'reversed'::"text", 'cancelled'::"text"])))
);


ALTER TABLE "public"."partner_commissions" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."partner_members" (
    "partner_id" "uuid" NOT NULL,
    "user_id" "uuid" NOT NULL,
    "role" "text" DEFAULT 'viewer'::"text" NOT NULL,
    "active" boolean DEFAULT true NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "partner_members_role_check" CHECK (("role" = ANY (ARRAY['owner'::"text", 'manager'::"text", 'viewer'::"text"])))
);


ALTER TABLE "public"."partner_members" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."partner_transactions" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "wallet_id" "uuid" NOT NULL,
    "commission_id" "uuid",
    "withdrawal_id" "uuid",
    "order_id" "uuid",
    "transaction_type" "text" NOT NULL,
    "direction" "text" NOT NULL,
    "amount_cents" bigint NOT NULL,
    "description" "text" NOT NULL,
    "idempotency_key" "text" NOT NULL,
    "created_by" "uuid",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "partner_transactions_amount_cents_check" CHECK (("amount_cents" > 0)),
    CONSTRAINT "partner_transactions_direction_check" CHECK (("direction" = ANY (ARRAY['credit'::"text", 'debit'::"text"]))),
    CONSTRAINT "partner_transactions_transaction_type_check" CHECK (("transaction_type" = ANY (ARRAY['commission_credit'::"text", 'purchase_debit'::"text", 'withdrawal_hold'::"text", 'withdrawal_release'::"text", 'commission_reversal'::"text", 'manual_credit'::"text", 'manual_debit'::"text", 'conversion_credit'::"text", 'conversion_debit'::"text"])))
);


ALTER TABLE "public"."partner_transactions" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."partner_wallets" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "partner_id" "uuid" NOT NULL,
    "wallet_type" "text" NOT NULL,
    "currency" character(3) DEFAULT 'BRL'::"bpchar" NOT NULL,
    "active" boolean DEFAULT true NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "partner_wallets_wallet_type_check" CHECK (("wallet_type" = ANY (ARRAY['cash_commission'::"text", 'store_credit'::"text"])))
);


ALTER TABLE "public"."partner_wallets" OWNER TO "postgres";


CREATE OR REPLACE VIEW "public"."partner_wallet_balances" WITH ("security_invoker"='true') AS
 SELECT "w"."id" AS "wallet_id",
    "w"."partner_id",
    "w"."wallet_type",
    "w"."currency",
    COALESCE("sum"(
        CASE
            WHEN ("t"."direction" = 'credit'::"text") THEN "t"."amount_cents"
            ELSE (- "t"."amount_cents")
        END), (0)::numeric) AS "balance_cents"
   FROM ("public"."partner_wallets" "w"
     LEFT JOIN "public"."partner_transactions" "t" ON (("t"."wallet_id" = "w"."id")))
  GROUP BY "w"."id", "w"."partner_id", "w"."wallet_type", "w"."currency";


ALTER VIEW "public"."partner_wallet_balances" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."partner_withdrawals" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "wallet_id" "uuid" NOT NULL,
    "partner_id" "uuid" NOT NULL,
    "requested_by" "uuid" NOT NULL,
    "amount_cents" bigint NOT NULL,
    "payout_method" "text" DEFAULT 'pix'::"text" NOT NULL,
    "payout_destination_ref" "text",
    "status" "text" DEFAULT 'pending'::"text" NOT NULL,
    "reviewed_by" "uuid",
    "rejection_reason" "text",
    "external_transfer_id" "text",
    "idempotency_key" "text" NOT NULL,
    "reviewed_at" timestamp with time zone,
    "paid_at" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "partner_withdrawals_amount_cents_check" CHECK (("amount_cents" > 0)),
    CONSTRAINT "partner_withdrawals_payout_method_check" CHECK (("payout_method" = ANY (ARRAY['pix'::"text", 'bank_transfer'::"text"]))),
    CONSTRAINT "partner_withdrawals_status_check" CHECK (("status" = ANY (ARRAY['pending'::"text", 'approved'::"text", 'processing'::"text", 'paid'::"text", 'rejected'::"text", 'cancelled'::"text", 'failed'::"text"])))
);


ALTER TABLE "public"."partner_withdrawals" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."partners" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "name" "text" NOT NULL,
    "legal_name" "text",
    "document" "text",
    "email" "text",
    "phone" "text",
    "slug" "text" NOT NULL,
    "logo_url" "text",
    "partner_type" "text" NOT NULL,
    "status" "text" DEFAULT 'pending'::"text" NOT NULL,
    "city" "text",
    "state" character(2),
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "partners_partner_type_check" CHECK (("partner_type" = ANY (ARRAY['gym'::"text", 'personal_trainer'::"text", 'influencer'::"text", 'reseller'::"text", 'commercial'::"text"]))),
    CONSTRAINT "partners_status_check" CHECK (("status" = ANY (ARRAY['pending'::"text", 'active'::"text", 'inactive'::"text", 'blocked'::"text"])))
);


ALTER TABLE "public"."partners" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."payment_events" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "payment_id" "uuid" NOT NULL,
    "provider_event_id" "text",
    "event_type" "text" NOT NULL,
    "previous_status" "text",
    "new_status" "text",
    "payload" "jsonb" DEFAULT '{}'::"jsonb" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."payment_events" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."payments" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "order_id" "uuid" NOT NULL,
    "provider" "text" DEFAULT 'asaas'::"text" NOT NULL,
    "provider_customer_id" "text",
    "provider_payment_id" "text",
    "payment_method" "text" NOT NULL,
    "status" "text" DEFAULT 'pending'::"text" NOT NULL,
    "currency" character(3) DEFAULT 'BRL'::"bpchar" NOT NULL,
    "amount_cents" bigint NOT NULL,
    "fee_cents" bigint DEFAULT 0 NOT NULL,
    "net_amount_cents" bigint,
    "installments" integer DEFAULT 1 NOT NULL,
    "payment_url" "text",
    "boleto_url" "text",
    "boleto_barcode" "text",
    "pix_copy_paste" "text",
    "pix_expires_at" timestamp with time zone,
    "card_brand" "text",
    "card_last_four" character(4),
    "idempotency_key" "text" NOT NULL,
    "failure_code" "text",
    "failure_message" "text",
    "due_at" timestamp with time zone,
    "paid_at" timestamp with time zone,
    "cancelled_at" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "payments_amount_cents_check" CHECK (("amount_cents" > 0)),
    CONSTRAINT "payments_fee_cents_check" CHECK (("fee_cents" >= 0)),
    CONSTRAINT "payments_installments_check" CHECK ((("installments" >= 1) AND ("installments" <= 24))),
    CONSTRAINT "payments_net_amount_cents_check" CHECK (("net_amount_cents" >= 0)),
    CONSTRAINT "payments_payment_method_check" CHECK (("payment_method" = ANY (ARRAY['pix'::"text", 'credit_card'::"text", 'debit_card'::"text", 'boleto'::"text"]))),
    CONSTRAINT "payments_status_check" CHECK (("status" = ANY (ARRAY['pending'::"text", 'processing'::"text", 'authorized'::"text", 'paid'::"text", 'failed'::"text", 'overdue'::"text", 'cancelled'::"text", 'partially_refunded'::"text", 'refunded'::"text", 'chargeback'::"text"])))
);


ALTER TABLE "public"."payments" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."product_costs" (
    "variant_id" "uuid" NOT NULL,
    "cost_cents" bigint NOT NULL,
    "supplier_reference" "text",
    CONSTRAINT "product_costs_cost_cents_check" CHECK (("cost_cents" >= 0))
);


ALTER TABLE "public"."product_costs" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."product_images" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "product_id" "uuid" NOT NULL,
    "url" "text" NOT NULL,
    "alt" "text",
    "position" integer DEFAULT 0 NOT NULL
);


ALTER TABLE "public"."product_images" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."product_variants" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "product_id" "uuid" NOT NULL,
    "sku" "text" NOT NULL,
    "name" "text" NOT NULL,
    "attributes" "jsonb" DEFAULT '{}'::"jsonb" NOT NULL,
    "price_cents" bigint NOT NULL,
    "compare_at_price_cents" bigint,
    "weight_grams" integer DEFAULT 0 NOT NULL,
    "height_cm" numeric(10,2),
    "width_cm" numeric(10,2),
    "length_cm" numeric(10,2),
    "active" boolean DEFAULT false NOT NULL,
    CONSTRAINT "product_variants_compare_at_price_cents_check" CHECK (("compare_at_price_cents" >= 0)),
    CONSTRAINT "product_variants_height_cm_check" CHECK (("height_cm" > (0)::numeric)),
    CONSTRAINT "product_variants_length_cm_check" CHECK (("length_cm" > (0)::numeric)),
    CONSTRAINT "product_variants_price_cents_check" CHECK (("price_cents" >= 0)),
    CONSTRAINT "product_variants_weight_grams_check" CHECK (("weight_grams" >= 0)),
    CONSTRAINT "product_variants_width_cm_check" CHECK (("width_cm" > (0)::numeric))
);


ALTER TABLE "public"."product_variants" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."products" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "category_id" "uuid" NOT NULL,
    "brand_id" "uuid",
    "manufacturer_id" "uuid",
    "slug" "text" NOT NULL,
    "name" "text" NOT NULL,
    "short_description" "text",
    "description" "text",
    "specifications" "jsonb" DEFAULT '{}'::"jsonb" NOT NULL,
    "nutrition_facts" "jsonb" DEFAULT '{}'::"jsonb" NOT NULL,
    "manufacturer_url" "text",
    "authenticity_verified" boolean DEFAULT false NOT NULL,
    "featured" boolean DEFAULT false NOT NULL,
    "new_release" boolean DEFAULT false NOT NULL,
    "best_seller" boolean DEFAULT false NOT NULL,
    "active" boolean DEFAULT false NOT NULL,
    "seo_title" "text",
    "seo_description" "text",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."products" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."profiles" (
    "id" "uuid" NOT NULL,
    "full_name" "text",
    "phone" "text",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."profiles" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."promotions" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "name" "text" NOT NULL,
    "description" "text",
    "promotion_type" "text" NOT NULL,
    "discount_percentage" numeric(5,2) DEFAULT 0 NOT NULL,
    "discount_cents" bigint DEFAULT 0 NOT NULL,
    "minimum_order_cents" bigint DEFAULT 0 NOT NULL,
    "priority" integer DEFAULT 0 NOT NULL,
    "stackable" boolean DEFAULT false NOT NULL,
    "rules" "jsonb" DEFAULT '{}'::"jsonb" NOT NULL,
    "active" boolean DEFAULT false NOT NULL,
    "starts_at" timestamp with time zone,
    "expires_at" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "promotions_check" CHECK ((("expires_at" IS NULL) OR ("starts_at" IS NULL) OR ("expires_at" > "starts_at"))),
    CONSTRAINT "promotions_discount_cents_check" CHECK (("discount_cents" >= 0)),
    CONSTRAINT "promotions_discount_percentage_check" CHECK ((("discount_percentage" >= (0)::numeric) AND ("discount_percentage" <= (100)::numeric))),
    CONSTRAINT "promotions_minimum_order_cents_check" CHECK (("minimum_order_cents" >= 0)),
    CONSTRAINT "promotions_promotion_type_check" CHECK (("promotion_type" = ANY (ARRAY['percentage'::"text", 'fixed'::"text", 'free_shipping'::"text", 'bundle'::"text"])))
);


ALTER TABLE "public"."promotions" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."refunds" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "payment_id" "uuid" NOT NULL,
    "provider_refund_id" "text",
    "amount_cents" bigint NOT NULL,
    "reason" "text",
    "status" "text" DEFAULT 'pending'::"text" NOT NULL,
    "requested_by" "uuid",
    "idempotency_key" "text" NOT NULL,
    "processed_at" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "refunds_amount_cents_check" CHECK (("amount_cents" > 0)),
    CONSTRAINT "refunds_status_check" CHECK (("status" = ANY (ARRAY['pending'::"text", 'processing'::"text", 'completed'::"text", 'failed'::"text", 'cancelled'::"text"])))
);


ALTER TABLE "public"."refunds" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."reviews" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "product_id" "uuid" NOT NULL,
    "customer_id" "uuid" NOT NULL,
    "order_item_id" "uuid",
    "rating" integer NOT NULL,
    "title" "text",
    "comment" "text",
    "display_name" "text",
    "verified_purchase" boolean DEFAULT false NOT NULL,
    "status" "text" DEFAULT 'pending'::"text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "reviews_rating_check" CHECK ((("rating" >= 1) AND ("rating" <= 5))),
    CONSTRAINT "reviews_status_check" CHECK (("status" = ANY (ARRAY['pending'::"text", 'approved'::"text", 'rejected'::"text"])))
);


ALTER TABLE "public"."reviews" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."shipments" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "order_id" "uuid" NOT NULL,
    "shipping_quote_id" "uuid",
    "provider" "text" NOT NULL,
    "external_shipment_id" "text",
    "service_name" "text" NOT NULL,
    "tracking_code" "text",
    "tracking_url" "text",
    "label_storage_path" "text",
    "shipping_cost_cents" bigint DEFAULT 0 NOT NULL,
    "charged_shipping_cents" bigint DEFAULT 0 NOT NULL,
    "status" "text" DEFAULT 'pending'::"text" NOT NULL,
    "estimated_delivery_at" timestamp with time zone,
    "shipped_at" timestamp with time zone,
    "delivered_at" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "shipments_charged_shipping_cents_check" CHECK (("charged_shipping_cents" >= 0)),
    CONSTRAINT "shipments_shipping_cost_cents_check" CHECK (("shipping_cost_cents" >= 0)),
    CONSTRAINT "shipments_status_check" CHECK (("status" = ANY (ARRAY['pending'::"text", 'label_created'::"text", 'ready_to_ship'::"text", 'posted'::"text", 'in_transit'::"text", 'out_for_delivery'::"text", 'delivered'::"text", 'failed'::"text", 'returned'::"text", 'cancelled'::"text"])))
);


ALTER TABLE "public"."shipments" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."shipping_quotes" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "user_id" "uuid",
    "cart_id" "uuid",
    "provider" "text" NOT NULL,
    "external_quote_id" "text",
    "service_code" "text",
    "service_name" "text" NOT NULL,
    "origin_postal_code" "text" NOT NULL,
    "destination_postal_code" "text" NOT NULL,
    "price_cents" bigint NOT NULL,
    "estimated_business_days" integer NOT NULL,
    "weight_grams" integer NOT NULL,
    "package_dimensions" "jsonb" DEFAULT '{}'::"jsonb" NOT NULL,
    "cart_fingerprint" "text" NOT NULL,
    "status" "text" DEFAULT 'active'::"text" NOT NULL,
    "expires_at" timestamp with time zone NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "shipping_quotes_destination_postal_code_check" CHECK (("destination_postal_code" ~ '^[0-9]{8}$'::"text")),
    CONSTRAINT "shipping_quotes_estimated_business_days_check" CHECK (("estimated_business_days" >= 0)),
    CONSTRAINT "shipping_quotes_origin_postal_code_check" CHECK (("origin_postal_code" ~ '^[0-9]{8}$'::"text")),
    CONSTRAINT "shipping_quotes_price_cents_check" CHECK (("price_cents" >= 0)),
    CONSTRAINT "shipping_quotes_status_check" CHECK (("status" = ANY (ARRAY['active'::"text", 'selected'::"text", 'expired'::"text", 'cancelled'::"text"]))),
    CONSTRAINT "shipping_quotes_weight_grams_check" CHECK (("weight_grams" >= 0))
);


ALTER TABLE "public"."shipping_quotes" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."stock_reservations" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "order_id" "uuid" NOT NULL,
    "variant_id" "uuid" NOT NULL,
    "quantity" integer NOT NULL,
    "status" "text" DEFAULT 'reserved'::"text" NOT NULL,
    "expires_at" timestamp with time zone NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "stock_reservations_quantity_check" CHECK (("quantity" > 0)),
    CONSTRAINT "stock_reservations_status_check" CHECK (("status" = ANY (ARRAY['reserved'::"text", 'confirmed'::"text", 'released'::"text", 'expired'::"text"])))
);


ALTER TABLE "public"."stock_reservations" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."store_settings" (
    "key" "text" NOT NULL,
    "value" "jsonb" NOT NULL,
    "description" "text",
    "is_public" boolean DEFAULT false NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."store_settings" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."tracking_events" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "shipment_id" "uuid" NOT NULL,
    "external_event_id" "text",
    "status" "text" NOT NULL,
    "description" "text" NOT NULL,
    "location" "text",
    "occurred_at" timestamp with time zone NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."tracking_events" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."user_roles" (
    "user_id" "uuid" NOT NULL,
    "role" "text" NOT NULL,
    CONSTRAINT "user_roles_role_check" CHECK (("role" = ANY (ARRAY['admin'::"text", 'operator'::"text", 'partner'::"text", 'customer'::"text"])))
);


ALTER TABLE "public"."user_roles" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."webhook_events" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "provider" "text" NOT NULL,
    "external_event_id" "text" NOT NULL,
    "event_type" "text" NOT NULL,
    "payload" "jsonb" DEFAULT '{}'::"jsonb" NOT NULL,
    "status" "text" DEFAULT 'received'::"text" NOT NULL,
    "attempts" integer DEFAULT 0 NOT NULL,
    "error_message" "text",
    "next_retry_at" timestamp with time zone,
    "processed_at" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "webhook_events_attempts_check" CHECK (("attempts" >= 0)),
    CONSTRAINT "webhook_events_status_check" CHECK (("status" = ANY (ARRAY['received'::"text", 'processing'::"text", 'processed'::"text", 'failed'::"text", 'ignored'::"text"])))
);


ALTER TABLE "public"."webhook_events" OWNER TO "postgres";


ALTER TABLE ONLY "public"."addresses"
    ADD CONSTRAINT "addresses_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."audit_logs"
    ADD CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."banners"
    ADD CONSTRAINT "banners_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."brands"
    ADD CONSTRAINT "brands_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."brands"
    ADD CONSTRAINT "brands_slug_key" UNIQUE ("slug");



ALTER TABLE ONLY "public"."cart_items"
    ADD CONSTRAINT "cart_items_cart_id_variant_id_key" UNIQUE ("cart_id", "variant_id");



ALTER TABLE ONLY "public"."cart_items"
    ADD CONSTRAINT "cart_items_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."carts"
    ADD CONSTRAINT "carts_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."categories"
    ADD CONSTRAINT "categories_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."categories"
    ADD CONSTRAINT "categories_slug_key" UNIQUE ("slug");



ALTER TABLE ONLY "public"."coupon_brands"
    ADD CONSTRAINT "coupon_brands_pkey" PRIMARY KEY ("coupon_id", "brand_id");



ALTER TABLE ONLY "public"."coupon_categories"
    ADD CONSTRAINT "coupon_categories_pkey" PRIMARY KEY ("coupon_id", "category_id");



ALTER TABLE ONLY "public"."coupon_products"
    ADD CONSTRAINT "coupon_products_pkey" PRIMARY KEY ("coupon_id", "product_id");



ALTER TABLE ONLY "public"."coupon_usages"
    ADD CONSTRAINT "coupon_usages_coupon_id_order_id_key" UNIQUE ("coupon_id", "order_id");



ALTER TABLE ONLY "public"."coupon_usages"
    ADD CONSTRAINT "coupon_usages_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."coupons"
    ADD CONSTRAINT "coupons_code_key" UNIQUE ("code");



ALTER TABLE ONLY "public"."coupons"
    ADD CONSTRAINT "coupons_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."favorites"
    ADD CONSTRAINT "favorites_pkey" PRIMARY KEY ("user_id", "product_id");



ALTER TABLE ONLY "public"."home_sections"
    ADD CONSTRAINT "home_sections_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."home_sections"
    ADD CONSTRAINT "home_sections_section_key_key" UNIQUE ("section_key");



ALTER TABLE ONLY "public"."institutional_pages"
    ADD CONSTRAINT "institutional_pages_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."institutional_pages"
    ADD CONSTRAINT "institutional_pages_slug_key" UNIQUE ("slug");



ALTER TABLE ONLY "public"."inventory_batches"
    ADD CONSTRAINT "inventory_batches_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."inventory_batches"
    ADD CONSTRAINT "inventory_batches_variant_id_lot_code_key" UNIQUE ("variant_id", "lot_code");



ALTER TABLE ONLY "public"."inventory_movements"
    ADD CONSTRAINT "inventory_movements_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."inventory"
    ADD CONSTRAINT "inventory_pkey" PRIMARY KEY ("variant_id");



ALTER TABLE ONLY "public"."manufacturers"
    ADD CONSTRAINT "manufacturers_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."newsletter_subscriptions"
    ADD CONSTRAINT "newsletter_subscriptions_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."order_addresses"
    ADD CONSTRAINT "order_addresses_order_id_address_type_key" UNIQUE ("order_id", "address_type");



ALTER TABLE ONLY "public"."order_addresses"
    ADD CONSTRAINT "order_addresses_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."order_items"
    ADD CONSTRAINT "order_items_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."order_status_history"
    ADD CONSTRAINT "order_status_history_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."orders"
    ADD CONSTRAINT "orders_customer_id_idempotency_key_key" UNIQUE ("customer_id", "idempotency_key");



ALTER TABLE ONLY "public"."orders"
    ADD CONSTRAINT "orders_order_number_key" UNIQUE ("order_number");



ALTER TABLE ONLY "public"."orders"
    ADD CONSTRAINT "orders_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."partner_benefit_configs"
    ADD CONSTRAINT "partner_benefit_configs_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."partner_benefit_requests"
    ADD CONSTRAINT "partner_benefit_requests_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."partner_commissions"
    ADD CONSTRAINT "partner_commissions_partner_id_order_id_commission_type_key" UNIQUE ("partner_id", "order_id", "commission_type");



ALTER TABLE ONLY "public"."partner_commissions"
    ADD CONSTRAINT "partner_commissions_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."partner_members"
    ADD CONSTRAINT "partner_members_pkey" PRIMARY KEY ("partner_id", "user_id");



ALTER TABLE ONLY "public"."partner_transactions"
    ADD CONSTRAINT "partner_transactions_idempotency_key_key" UNIQUE ("idempotency_key");



ALTER TABLE ONLY "public"."partner_transactions"
    ADD CONSTRAINT "partner_transactions_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."partner_wallets"
    ADD CONSTRAINT "partner_wallets_partner_id_wallet_type_key" UNIQUE ("partner_id", "wallet_type");



ALTER TABLE ONLY "public"."partner_wallets"
    ADD CONSTRAINT "partner_wallets_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."partner_withdrawals"
    ADD CONSTRAINT "partner_withdrawals_idempotency_key_key" UNIQUE ("idempotency_key");



ALTER TABLE ONLY "public"."partner_withdrawals"
    ADD CONSTRAINT "partner_withdrawals_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."partners"
    ADD CONSTRAINT "partners_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."partners"
    ADD CONSTRAINT "partners_slug_key" UNIQUE ("slug");



ALTER TABLE ONLY "public"."payment_events"
    ADD CONSTRAINT "payment_events_payment_id_provider_event_id_key" UNIQUE ("payment_id", "provider_event_id");



ALTER TABLE ONLY "public"."payment_events"
    ADD CONSTRAINT "payment_events_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."payments"
    ADD CONSTRAINT "payments_idempotency_key_key" UNIQUE ("idempotency_key");



ALTER TABLE ONLY "public"."payments"
    ADD CONSTRAINT "payments_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."payments"
    ADD CONSTRAINT "payments_provider_provider_payment_id_key" UNIQUE ("provider", "provider_payment_id");



ALTER TABLE ONLY "public"."product_costs"
    ADD CONSTRAINT "product_costs_pkey" PRIMARY KEY ("variant_id");



ALTER TABLE ONLY "public"."product_images"
    ADD CONSTRAINT "product_images_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."product_variants"
    ADD CONSTRAINT "product_variants_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."product_variants"
    ADD CONSTRAINT "product_variants_sku_key" UNIQUE ("sku");



ALTER TABLE ONLY "public"."products"
    ADD CONSTRAINT "products_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."products"
    ADD CONSTRAINT "products_slug_key" UNIQUE ("slug");



ALTER TABLE ONLY "public"."profiles"
    ADD CONSTRAINT "profiles_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."promotions"
    ADD CONSTRAINT "promotions_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."refunds"
    ADD CONSTRAINT "refunds_idempotency_key_key" UNIQUE ("idempotency_key");



ALTER TABLE ONLY "public"."refunds"
    ADD CONSTRAINT "refunds_payment_id_provider_refund_id_key" UNIQUE ("payment_id", "provider_refund_id");



ALTER TABLE ONLY "public"."refunds"
    ADD CONSTRAINT "refunds_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."reviews"
    ADD CONSTRAINT "reviews_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."reviews"
    ADD CONSTRAINT "reviews_product_id_customer_id_key" UNIQUE ("product_id", "customer_id");



ALTER TABLE ONLY "public"."shipments"
    ADD CONSTRAINT "shipments_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."shipments"
    ADD CONSTRAINT "shipments_provider_external_shipment_id_key" UNIQUE ("provider", "external_shipment_id");



ALTER TABLE ONLY "public"."shipping_quotes"
    ADD CONSTRAINT "shipping_quotes_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."stock_reservations"
    ADD CONSTRAINT "stock_reservations_order_id_variant_id_key" UNIQUE ("order_id", "variant_id");



ALTER TABLE ONLY "public"."stock_reservations"
    ADD CONSTRAINT "stock_reservations_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."store_settings"
    ADD CONSTRAINT "store_settings_pkey" PRIMARY KEY ("key");



ALTER TABLE ONLY "public"."tracking_events"
    ADD CONSTRAINT "tracking_events_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."tracking_events"
    ADD CONSTRAINT "tracking_events_shipment_id_external_event_id_key" UNIQUE ("shipment_id", "external_event_id");



ALTER TABLE ONLY "public"."user_roles"
    ADD CONSTRAINT "user_roles_pkey" PRIMARY KEY ("user_id", "role");



ALTER TABLE ONLY "public"."webhook_events"
    ADD CONSTRAINT "webhook_events_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."webhook_events"
    ADD CONSTRAINT "webhook_events_provider_external_event_id_key" UNIQUE ("provider", "external_event_id");



CREATE UNIQUE INDEX "idx_addresses_default" ON "public"."addresses" USING "btree" ("user_id") WHERE ("is_default" = true);



CREATE INDEX "idx_addresses_user" ON "public"."addresses" USING "btree" ("user_id");



CREATE INDEX "idx_audit_logs_actor" ON "public"."audit_logs" USING "btree" ("actor_id");



CREATE INDEX "idx_audit_logs_created" ON "public"."audit_logs" USING "btree" ("created_at" DESC);



CREATE INDEX "idx_audit_logs_entity" ON "public"."audit_logs" USING "btree" ("entity_type", "entity_id");



CREATE INDEX "idx_banners_placement" ON "public"."banners" USING "btree" ("placement", "active", "position");



CREATE INDEX "idx_batches_variant" ON "public"."inventory_batches" USING "btree" ("variant_id");



CREATE INDEX "idx_benefit_requests_partner" ON "public"."partner_benefit_requests" USING "btree" ("partner_id");



CREATE INDEX "idx_cart_items_cart" ON "public"."cart_items" USING "btree" ("cart_id");



CREATE INDEX "idx_cart_items_variant" ON "public"."cart_items" USING "btree" ("variant_id");



CREATE UNIQUE INDEX "idx_carts_active_user" ON "public"."carts" USING "btree" ("user_id") WHERE ("status" = 'active'::"text");



CREATE INDEX "idx_carts_user" ON "public"."carts" USING "btree" ("user_id");



CREATE INDEX "idx_commissions_order" ON "public"."partner_commissions" USING "btree" ("order_id");



CREATE INDEX "idx_commissions_partner" ON "public"."partner_commissions" USING "btree" ("partner_id", "status");



CREATE INDEX "idx_coupon_usages_customer" ON "public"."coupon_usages" USING "btree" ("coupon_id", "customer_id");



CREATE INDEX "idx_coupons_active" ON "public"."coupons" USING "btree" ("active", "expires_at");



CREATE INDEX "idx_coupons_partner" ON "public"."coupons" USING "btree" ("partner_id");



CREATE INDEX "idx_favorites_product" ON "public"."favorites" USING "btree" ("product_id");



CREATE INDEX "idx_home_sections_position" ON "public"."home_sections" USING "btree" ("active", "position");



CREATE INDEX "idx_images_product" ON "public"."product_images" USING "btree" ("product_id");



CREATE INDEX "idx_movements_variant" ON "public"."inventory_movements" USING "btree" ("variant_id");



CREATE UNIQUE INDEX "idx_newsletter_email" ON "public"."newsletter_subscriptions" USING "btree" ("lower"("btrim"("email")));



CREATE INDEX "idx_order_history_order" ON "public"."order_status_history" USING "btree" ("order_id", "created_at" DESC);



CREATE INDEX "idx_order_items_order" ON "public"."order_items" USING "btree" ("order_id");



CREATE INDEX "idx_orders_customer" ON "public"."orders" USING "btree" ("customer_id", "created_at" DESC);



CREATE INDEX "idx_orders_partner" ON "public"."orders" USING "btree" ("partner_id");



CREATE INDEX "idx_orders_status" ON "public"."orders" USING "btree" ("status");



CREATE UNIQUE INDEX "idx_partner_active_config" ON "public"."partner_benefit_configs" USING "btree" ("partner_id") WHERE ("active" = true);



CREATE INDEX "idx_partner_members_user" ON "public"."partner_members" USING "btree" ("user_id");



CREATE INDEX "idx_partner_transactions_commission" ON "public"."partner_transactions" USING "btree" ("commission_id");



CREATE INDEX "idx_partner_transactions_wallet" ON "public"."partner_transactions" USING "btree" ("wallet_id", "created_at" DESC);



CREATE INDEX "idx_partner_transactions_withdrawal" ON "public"."partner_transactions" USING "btree" ("withdrawal_id");



CREATE INDEX "idx_payment_events_payment" ON "public"."payment_events" USING "btree" ("payment_id", "created_at" DESC);



CREATE INDEX "idx_payments_created" ON "public"."payments" USING "btree" ("created_at" DESC);



CREATE INDEX "idx_payments_order" ON "public"."payments" USING "btree" ("order_id");



CREATE INDEX "idx_payments_status" ON "public"."payments" USING "btree" ("status");



CREATE INDEX "idx_products_brand" ON "public"."products" USING "btree" ("brand_id");



CREATE INDEX "idx_products_category" ON "public"."products" USING "btree" ("category_id");



CREATE INDEX "idx_products_manufacturer" ON "public"."products" USING "btree" ("manufacturer_id");



CREATE INDEX "idx_products_search" ON "public"."products" USING "gin" ("to_tsvector"('"portuguese"'::"regconfig", ((COALESCE("name", ''::"text") || ' '::"text") || COALESCE("description", ''::"text"))));



CREATE INDEX "idx_promotions_active" ON "public"."promotions" USING "btree" ("active", "starts_at", "expires_at");



CREATE INDEX "idx_refunds_payment" ON "public"."refunds" USING "btree" ("payment_id");



CREATE INDEX "idx_reviews_product" ON "public"."reviews" USING "btree" ("product_id", "status");



CREATE INDEX "idx_shipments_order" ON "public"."shipments" USING "btree" ("order_id");



CREATE INDEX "idx_shipments_status" ON "public"."shipments" USING "btree" ("status");



CREATE INDEX "idx_shipments_tracking" ON "public"."shipments" USING "btree" ("tracking_code");



CREATE INDEX "idx_shipping_quotes_cart" ON "public"."shipping_quotes" USING "btree" ("cart_id");



CREATE INDEX "idx_shipping_quotes_expiration" ON "public"."shipping_quotes" USING "btree" ("expires_at");



CREATE INDEX "idx_shipping_quotes_user" ON "public"."shipping_quotes" USING "btree" ("user_id");



CREATE INDEX "idx_stock_reservations_expiry" ON "public"."stock_reservations" USING "btree" ("status", "expires_at");



CREATE INDEX "idx_tracking_events_shipment" ON "public"."tracking_events" USING "btree" ("shipment_id", "occurred_at" DESC);



CREATE INDEX "idx_variants_product" ON "public"."product_variants" USING "btree" ("product_id");



CREATE INDEX "idx_webhook_events_status" ON "public"."webhook_events" USING "btree" ("status", "next_retry_at");



CREATE INDEX "idx_withdrawals_partner" ON "public"."partner_withdrawals" USING "btree" ("partner_id", "status");



CREATE OR REPLACE TRIGGER "partner_ledger_immutable" BEFORE DELETE OR UPDATE ON "public"."partner_transactions" FOR EACH ROW EXECUTE FUNCTION "private"."prevent_ledger_change"();



CREATE OR REPLACE TRIGGER "pura_forca_touch_updated_at" BEFORE UPDATE ON "public"."addresses" FOR EACH ROW EXECUTE FUNCTION "private"."touch_updated_at"();



CREATE OR REPLACE TRIGGER "pura_forca_touch_updated_at" BEFORE UPDATE ON "public"."banners" FOR EACH ROW EXECUTE FUNCTION "private"."touch_updated_at"();



CREATE OR REPLACE TRIGGER "pura_forca_touch_updated_at" BEFORE UPDATE ON "public"."cart_items" FOR EACH ROW EXECUTE FUNCTION "private"."touch_updated_at"();



CREATE OR REPLACE TRIGGER "pura_forca_touch_updated_at" BEFORE UPDATE ON "public"."carts" FOR EACH ROW EXECUTE FUNCTION "private"."touch_updated_at"();



CREATE OR REPLACE TRIGGER "pura_forca_touch_updated_at" BEFORE UPDATE ON "public"."coupons" FOR EACH ROW EXECUTE FUNCTION "private"."touch_updated_at"();



CREATE OR REPLACE TRIGGER "pura_forca_touch_updated_at" BEFORE UPDATE ON "public"."home_sections" FOR EACH ROW EXECUTE FUNCTION "private"."touch_updated_at"();



CREATE OR REPLACE TRIGGER "pura_forca_touch_updated_at" BEFORE UPDATE ON "public"."institutional_pages" FOR EACH ROW EXECUTE FUNCTION "private"."touch_updated_at"();



CREATE OR REPLACE TRIGGER "pura_forca_touch_updated_at" BEFORE UPDATE ON "public"."inventory" FOR EACH ROW EXECUTE FUNCTION "private"."touch_updated_at"();



CREATE OR REPLACE TRIGGER "pura_forca_touch_updated_at" BEFORE UPDATE ON "public"."newsletter_subscriptions" FOR EACH ROW EXECUTE FUNCTION "private"."touch_updated_at"();



CREATE OR REPLACE TRIGGER "pura_forca_touch_updated_at" BEFORE UPDATE ON "public"."orders" FOR EACH ROW EXECUTE FUNCTION "private"."touch_updated_at"();



CREATE OR REPLACE TRIGGER "pura_forca_touch_updated_at" BEFORE UPDATE ON "public"."partner_benefit_configs" FOR EACH ROW EXECUTE FUNCTION "private"."touch_updated_at"();



CREATE OR REPLACE TRIGGER "pura_forca_touch_updated_at" BEFORE UPDATE ON "public"."partner_commissions" FOR EACH ROW EXECUTE FUNCTION "private"."touch_updated_at"();



CREATE OR REPLACE TRIGGER "pura_forca_touch_updated_at" BEFORE UPDATE ON "public"."partner_wallets" FOR EACH ROW EXECUTE FUNCTION "private"."touch_updated_at"();



CREATE OR REPLACE TRIGGER "pura_forca_touch_updated_at" BEFORE UPDATE ON "public"."partner_withdrawals" FOR EACH ROW EXECUTE FUNCTION "private"."touch_updated_at"();



CREATE OR REPLACE TRIGGER "pura_forca_touch_updated_at" BEFORE UPDATE ON "public"."partners" FOR EACH ROW EXECUTE FUNCTION "private"."touch_updated_at"();



CREATE OR REPLACE TRIGGER "pura_forca_touch_updated_at" BEFORE UPDATE ON "public"."payments" FOR EACH ROW EXECUTE FUNCTION "private"."touch_updated_at"();



CREATE OR REPLACE TRIGGER "pura_forca_touch_updated_at" BEFORE UPDATE ON "public"."products" FOR EACH ROW EXECUTE FUNCTION "private"."touch_updated_at"();



CREATE OR REPLACE TRIGGER "pura_forca_touch_updated_at" BEFORE UPDATE ON "public"."profiles" FOR EACH ROW EXECUTE FUNCTION "private"."touch_updated_at"();



CREATE OR REPLACE TRIGGER "pura_forca_touch_updated_at" BEFORE UPDATE ON "public"."promotions" FOR EACH ROW EXECUTE FUNCTION "private"."touch_updated_at"();



CREATE OR REPLACE TRIGGER "pura_forca_touch_updated_at" BEFORE UPDATE ON "public"."refunds" FOR EACH ROW EXECUTE FUNCTION "private"."touch_updated_at"();



CREATE OR REPLACE TRIGGER "pura_forca_touch_updated_at" BEFORE UPDATE ON "public"."reviews" FOR EACH ROW EXECUTE FUNCTION "private"."touch_updated_at"();



CREATE OR REPLACE TRIGGER "pura_forca_touch_updated_at" BEFORE UPDATE ON "public"."shipments" FOR EACH ROW EXECUTE FUNCTION "private"."touch_updated_at"();



CREATE OR REPLACE TRIGGER "pura_forca_touch_updated_at" BEFORE UPDATE ON "public"."store_settings" FOR EACH ROW EXECUTE FUNCTION "private"."touch_updated_at"();



ALTER TABLE ONLY "public"."addresses"
    ADD CONSTRAINT "addresses_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."audit_logs"
    ADD CONSTRAINT "audit_logs_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "public"."profiles"("id");



ALTER TABLE ONLY "public"."brands"
    ADD CONSTRAINT "brands_manufacturer_id_fkey" FOREIGN KEY ("manufacturer_id") REFERENCES "public"."manufacturers"("id");



ALTER TABLE ONLY "public"."cart_items"
    ADD CONSTRAINT "cart_items_cart_id_fkey" FOREIGN KEY ("cart_id") REFERENCES "public"."carts"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."cart_items"
    ADD CONSTRAINT "cart_items_variant_id_fkey" FOREIGN KEY ("variant_id") REFERENCES "public"."product_variants"("id");



ALTER TABLE ONLY "public"."carts"
    ADD CONSTRAINT "carts_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."categories"
    ADD CONSTRAINT "categories_parent_id_fkey" FOREIGN KEY ("parent_id") REFERENCES "public"."categories"("id");



ALTER TABLE ONLY "public"."coupon_brands"
    ADD CONSTRAINT "coupon_brands_brand_id_fkey" FOREIGN KEY ("brand_id") REFERENCES "public"."brands"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."coupon_brands"
    ADD CONSTRAINT "coupon_brands_coupon_id_fkey" FOREIGN KEY ("coupon_id") REFERENCES "public"."coupons"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."coupon_categories"
    ADD CONSTRAINT "coupon_categories_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."coupon_categories"
    ADD CONSTRAINT "coupon_categories_coupon_id_fkey" FOREIGN KEY ("coupon_id") REFERENCES "public"."coupons"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."coupon_products"
    ADD CONSTRAINT "coupon_products_coupon_id_fkey" FOREIGN KEY ("coupon_id") REFERENCES "public"."coupons"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."coupon_products"
    ADD CONSTRAINT "coupon_products_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."coupon_usages"
    ADD CONSTRAINT "coupon_usages_coupon_id_fkey" FOREIGN KEY ("coupon_id") REFERENCES "public"."coupons"("id");



ALTER TABLE ONLY "public"."coupon_usages"
    ADD CONSTRAINT "coupon_usages_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "public"."profiles"("id");



ALTER TABLE ONLY "public"."coupon_usages"
    ADD CONSTRAINT "coupon_usages_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id");



ALTER TABLE ONLY "public"."coupons"
    ADD CONSTRAINT "coupons_partner_id_fkey" FOREIGN KEY ("partner_id") REFERENCES "public"."partners"("id");



ALTER TABLE ONLY "public"."favorites"
    ADD CONSTRAINT "favorites_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."favorites"
    ADD CONSTRAINT "favorites_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."inventory_batches"
    ADD CONSTRAINT "inventory_batches_variant_id_fkey" FOREIGN KEY ("variant_id") REFERENCES "public"."product_variants"("id");



ALTER TABLE ONLY "public"."inventory_movements"
    ADD CONSTRAINT "inventory_movements_batch_id_fkey" FOREIGN KEY ("batch_id") REFERENCES "public"."inventory_batches"("id");



ALTER TABLE ONLY "public"."inventory_movements"
    ADD CONSTRAINT "inventory_movements_variant_id_fkey" FOREIGN KEY ("variant_id") REFERENCES "public"."product_variants"("id");



ALTER TABLE ONLY "public"."inventory"
    ADD CONSTRAINT "inventory_variant_id_fkey" FOREIGN KEY ("variant_id") REFERENCES "public"."product_variants"("id");



ALTER TABLE ONLY "public"."newsletter_subscriptions"
    ADD CONSTRAINT "newsletter_subscriptions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id");



ALTER TABLE ONLY "public"."order_addresses"
    ADD CONSTRAINT "order_addresses_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id");



ALTER TABLE ONLY "public"."order_items"
    ADD CONSTRAINT "order_items_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id");



ALTER TABLE ONLY "public"."order_items"
    ADD CONSTRAINT "order_items_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id");



ALTER TABLE ONLY "public"."order_items"
    ADD CONSTRAINT "order_items_variant_id_fkey" FOREIGN KEY ("variant_id") REFERENCES "public"."product_variants"("id");



ALTER TABLE ONLY "public"."order_status_history"
    ADD CONSTRAINT "order_status_history_changed_by_fkey" FOREIGN KEY ("changed_by") REFERENCES "public"."profiles"("id");



ALTER TABLE ONLY "public"."order_status_history"
    ADD CONSTRAINT "order_status_history_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id");



ALTER TABLE ONLY "public"."orders"
    ADD CONSTRAINT "orders_cart_id_fkey" FOREIGN KEY ("cart_id") REFERENCES "public"."carts"("id");



ALTER TABLE ONLY "public"."orders"
    ADD CONSTRAINT "orders_coupon_id_fkey" FOREIGN KEY ("coupon_id") REFERENCES "public"."coupons"("id");



ALTER TABLE ONLY "public"."orders"
    ADD CONSTRAINT "orders_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "public"."profiles"("id");



ALTER TABLE ONLY "public"."orders"
    ADD CONSTRAINT "orders_partner_id_fkey" FOREIGN KEY ("partner_id") REFERENCES "public"."partners"("id");



ALTER TABLE ONLY "public"."partner_benefit_configs"
    ADD CONSTRAINT "partner_benefit_configs_partner_id_fkey" FOREIGN KEY ("partner_id") REFERENCES "public"."partners"("id");



ALTER TABLE ONLY "public"."partner_benefit_requests"
    ADD CONSTRAINT "partner_benefit_requests_partner_id_fkey" FOREIGN KEY ("partner_id") REFERENCES "public"."partners"("id");



ALTER TABLE ONLY "public"."partner_benefit_requests"
    ADD CONSTRAINT "partner_benefit_requests_requested_by_fkey" FOREIGN KEY ("requested_by") REFERENCES "public"."profiles"("id");



ALTER TABLE ONLY "public"."partner_benefit_requests"
    ADD CONSTRAINT "partner_benefit_requests_reviewed_by_fkey" FOREIGN KEY ("reviewed_by") REFERENCES "public"."profiles"("id");



ALTER TABLE ONLY "public"."partner_commissions"
    ADD CONSTRAINT "partner_commissions_benefit_config_id_fkey" FOREIGN KEY ("benefit_config_id") REFERENCES "public"."partner_benefit_configs"("id");



ALTER TABLE ONLY "public"."partner_commissions"
    ADD CONSTRAINT "partner_commissions_coupon_id_fkey" FOREIGN KEY ("coupon_id") REFERENCES "public"."coupons"("id");



ALTER TABLE ONLY "public"."partner_commissions"
    ADD CONSTRAINT "partner_commissions_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id");



ALTER TABLE ONLY "public"."partner_commissions"
    ADD CONSTRAINT "partner_commissions_partner_id_fkey" FOREIGN KEY ("partner_id") REFERENCES "public"."partners"("id");



ALTER TABLE ONLY "public"."partner_commissions"
    ADD CONSTRAINT "partner_commissions_wallet_id_fkey" FOREIGN KEY ("wallet_id") REFERENCES "public"."partner_wallets"("id");



ALTER TABLE ONLY "public"."partner_members"
    ADD CONSTRAINT "partner_members_partner_id_fkey" FOREIGN KEY ("partner_id") REFERENCES "public"."partners"("id");



ALTER TABLE ONLY "public"."partner_members"
    ADD CONSTRAINT "partner_members_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id");



ALTER TABLE ONLY "public"."partner_transactions"
    ADD CONSTRAINT "partner_transactions_commission_id_fkey" FOREIGN KEY ("commission_id") REFERENCES "public"."partner_commissions"("id");



ALTER TABLE ONLY "public"."partner_transactions"
    ADD CONSTRAINT "partner_transactions_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "public"."profiles"("id");



ALTER TABLE ONLY "public"."partner_transactions"
    ADD CONSTRAINT "partner_transactions_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id");



ALTER TABLE ONLY "public"."partner_transactions"
    ADD CONSTRAINT "partner_transactions_wallet_id_fkey" FOREIGN KEY ("wallet_id") REFERENCES "public"."partner_wallets"("id");



ALTER TABLE ONLY "public"."partner_transactions"
    ADD CONSTRAINT "partner_transactions_withdrawal_id_fkey" FOREIGN KEY ("withdrawal_id") REFERENCES "public"."partner_withdrawals"("id");



ALTER TABLE ONLY "public"."partner_wallets"
    ADD CONSTRAINT "partner_wallets_partner_id_fkey" FOREIGN KEY ("partner_id") REFERENCES "public"."partners"("id");



ALTER TABLE ONLY "public"."partner_withdrawals"
    ADD CONSTRAINT "partner_withdrawals_partner_id_fkey" FOREIGN KEY ("partner_id") REFERENCES "public"."partners"("id");



ALTER TABLE ONLY "public"."partner_withdrawals"
    ADD CONSTRAINT "partner_withdrawals_requested_by_fkey" FOREIGN KEY ("requested_by") REFERENCES "public"."profiles"("id");



ALTER TABLE ONLY "public"."partner_withdrawals"
    ADD CONSTRAINT "partner_withdrawals_reviewed_by_fkey" FOREIGN KEY ("reviewed_by") REFERENCES "public"."profiles"("id");



ALTER TABLE ONLY "public"."partner_withdrawals"
    ADD CONSTRAINT "partner_withdrawals_wallet_id_fkey" FOREIGN KEY ("wallet_id") REFERENCES "public"."partner_wallets"("id");



ALTER TABLE ONLY "public"."payment_events"
    ADD CONSTRAINT "payment_events_payment_id_fkey" FOREIGN KEY ("payment_id") REFERENCES "public"."payments"("id");



ALTER TABLE ONLY "public"."payments"
    ADD CONSTRAINT "payments_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id");



ALTER TABLE ONLY "public"."product_costs"
    ADD CONSTRAINT "product_costs_variant_id_fkey" FOREIGN KEY ("variant_id") REFERENCES "public"."product_variants"("id");



ALTER TABLE ONLY "public"."product_images"
    ADD CONSTRAINT "product_images_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."product_variants"
    ADD CONSTRAINT "product_variants_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id");



ALTER TABLE ONLY "public"."products"
    ADD CONSTRAINT "products_brand_id_fkey" FOREIGN KEY ("brand_id") REFERENCES "public"."brands"("id");



ALTER TABLE ONLY "public"."products"
    ADD CONSTRAINT "products_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id");



ALTER TABLE ONLY "public"."products"
    ADD CONSTRAINT "products_manufacturer_id_fkey" FOREIGN KEY ("manufacturer_id") REFERENCES "public"."manufacturers"("id");



ALTER TABLE ONLY "public"."profiles"
    ADD CONSTRAINT "profiles_id_fkey" FOREIGN KEY ("id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."refunds"
    ADD CONSTRAINT "refunds_payment_id_fkey" FOREIGN KEY ("payment_id") REFERENCES "public"."payments"("id");



ALTER TABLE ONLY "public"."refunds"
    ADD CONSTRAINT "refunds_requested_by_fkey" FOREIGN KEY ("requested_by") REFERENCES "public"."profiles"("id");



ALTER TABLE ONLY "public"."reviews"
    ADD CONSTRAINT "reviews_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "public"."profiles"("id");



ALTER TABLE ONLY "public"."reviews"
    ADD CONSTRAINT "reviews_order_item_id_fkey" FOREIGN KEY ("order_item_id") REFERENCES "public"."order_items"("id");



ALTER TABLE ONLY "public"."reviews"
    ADD CONSTRAINT "reviews_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id");



ALTER TABLE ONLY "public"."shipments"
    ADD CONSTRAINT "shipments_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id");



ALTER TABLE ONLY "public"."shipments"
    ADD CONSTRAINT "shipments_shipping_quote_id_fkey" FOREIGN KEY ("shipping_quote_id") REFERENCES "public"."shipping_quotes"("id");



ALTER TABLE ONLY "public"."shipping_quotes"
    ADD CONSTRAINT "shipping_quotes_cart_id_fkey" FOREIGN KEY ("cart_id") REFERENCES "public"."carts"("id");



ALTER TABLE ONLY "public"."shipping_quotes"
    ADD CONSTRAINT "shipping_quotes_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id");



ALTER TABLE ONLY "public"."stock_reservations"
    ADD CONSTRAINT "stock_reservations_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id");



ALTER TABLE ONLY "public"."stock_reservations"
    ADD CONSTRAINT "stock_reservations_variant_id_fkey" FOREIGN KEY ("variant_id") REFERENCES "public"."product_variants"("id");



ALTER TABLE ONLY "public"."tracking_events"
    ADD CONSTRAINT "tracking_events_shipment_id_fkey" FOREIGN KEY ("shipment_id") REFERENCES "public"."shipments"("id");



ALTER TABLE ONLY "public"."user_roles"
    ADD CONSTRAINT "user_roles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE "public"."addresses" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "addresses_owner" ON "public"."addresses" TO "authenticated" USING (("user_id" = "auth"."uid"())) WITH CHECK (("user_id" = "auth"."uid"()));



CREATE POLICY "admin_manage" ON "public"."banners" TO "authenticated" USING ("private"."is_admin"()) WITH CHECK ("private"."is_admin"());



CREATE POLICY "admin_manage" ON "public"."brands" TO "authenticated" USING ("private"."is_admin"()) WITH CHECK ("private"."is_admin"());



CREATE POLICY "admin_manage" ON "public"."categories" TO "authenticated" USING ("private"."is_admin"()) WITH CHECK ("private"."is_admin"());



CREATE POLICY "admin_manage" ON "public"."home_sections" TO "authenticated" USING ("private"."is_admin"()) WITH CHECK ("private"."is_admin"());



CREATE POLICY "admin_manage" ON "public"."institutional_pages" TO "authenticated" USING ("private"."is_admin"()) WITH CHECK ("private"."is_admin"());



CREATE POLICY "admin_manage" ON "public"."manufacturers" TO "authenticated" USING ("private"."is_admin"()) WITH CHECK ("private"."is_admin"());



CREATE POLICY "admin_manage" ON "public"."product_costs" TO "authenticated" USING ("private"."is_admin"()) WITH CHECK ("private"."is_admin"());



CREATE POLICY "admin_manage" ON "public"."product_images" TO "authenticated" USING ("private"."is_admin"()) WITH CHECK ("private"."is_admin"());



CREATE POLICY "admin_manage" ON "public"."product_variants" TO "authenticated" USING ("private"."is_admin"()) WITH CHECK ("private"."is_admin"());



CREATE POLICY "admin_manage" ON "public"."products" TO "authenticated" USING ("private"."is_admin"()) WITH CHECK ("private"."is_admin"());



CREATE POLICY "admin_manage" ON "public"."store_settings" TO "authenticated" USING ("private"."is_admin"()) WITH CHECK ("private"."is_admin"());



CREATE POLICY "admin_read" ON "public"."coupon_brands" FOR SELECT TO "authenticated" USING ("private"."is_admin"());



CREATE POLICY "admin_read" ON "public"."coupon_categories" FOR SELECT TO "authenticated" USING ("private"."is_admin"());



CREATE POLICY "admin_read" ON "public"."coupon_products" FOR SELECT TO "authenticated" USING ("private"."is_admin"());



CREATE POLICY "admin_read" ON "public"."coupon_usages" FOR SELECT TO "authenticated" USING ("private"."is_admin"());



CREATE POLICY "admin_read" ON "public"."coupons" FOR SELECT TO "authenticated" USING ("private"."is_admin"());



CREATE POLICY "admin_read" ON "public"."inventory" FOR SELECT TO "authenticated" USING ("private"."is_admin"());



CREATE POLICY "admin_read" ON "public"."inventory_batches" FOR SELECT TO "authenticated" USING ("private"."is_admin"());



CREATE POLICY "admin_read" ON "public"."inventory_movements" FOR SELECT TO "authenticated" USING ("private"."is_admin"());



CREATE POLICY "admin_read" ON "public"."order_addresses" FOR SELECT TO "authenticated" USING ("private"."is_admin"());



CREATE POLICY "admin_read" ON "public"."order_items" FOR SELECT TO "authenticated" USING ("private"."is_admin"());



CREATE POLICY "admin_read" ON "public"."order_status_history" FOR SELECT TO "authenticated" USING ("private"."is_admin"());



CREATE POLICY "admin_read" ON "public"."orders" FOR SELECT TO "authenticated" USING ("private"."is_admin"());



CREATE POLICY "admin_read" ON "public"."stock_reservations" FOR SELECT TO "authenticated" USING ("private"."is_admin"());



ALTER TABLE "public"."audit_logs" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."banners" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "banners_public_read" ON "public"."banners" FOR SELECT TO "authenticated", "anon" USING ((("active" = true) AND (("starts_at" IS NULL) OR ("starts_at" <= "now"())) AND (("expires_at" IS NULL) OR ("expires_at" > "now"()))));



ALTER TABLE "public"."brands" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."cart_items" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "cart_items_owner_read" ON "public"."cart_items" FOR SELECT TO "authenticated" USING ((EXISTS ( SELECT 1
   FROM "public"."carts" "c"
  WHERE (("c"."id" = "cart_items"."cart_id") AND ("c"."user_id" = "auth"."uid"())))));



ALTER TABLE "public"."carts" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "carts_owner_read" ON "public"."carts" FOR SELECT TO "authenticated" USING (("user_id" = "auth"."uid"()));



ALTER TABLE "public"."categories" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "commissions_partner_read" ON "public"."partner_commissions" FOR SELECT TO "authenticated" USING (("private"."is_admin"() OR "private"."is_partner_member"("partner_id")));



ALTER TABLE "public"."coupon_brands" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."coupon_categories" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."coupon_products" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."coupon_usages" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "coupon_usages_owner_read" ON "public"."coupon_usages" FOR SELECT TO "authenticated" USING (("customer_id" = "auth"."uid"()));



ALTER TABLE "public"."coupons" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."favorites" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "favorites_owner" ON "public"."favorites" TO "authenticated" USING (("user_id" = "auth"."uid"())) WITH CHECK (("user_id" = "auth"."uid"()));



ALTER TABLE "public"."home_sections" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "home_sections_public_read" ON "public"."home_sections" FOR SELECT TO "authenticated", "anon" USING (("active" = true));



ALTER TABLE "public"."institutional_pages" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "institutional_public_read" ON "public"."institutional_pages" FOR SELECT TO "authenticated", "anon" USING ((("active" = true) AND ("published_at" IS NOT NULL) AND ("published_at" <= "now"())));



ALTER TABLE "public"."inventory" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."inventory_batches" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."inventory_movements" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."manufacturers" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "newsletter_admin_read" ON "public"."newsletter_subscriptions" FOR SELECT TO "authenticated" USING ("private"."is_admin"());



ALTER TABLE "public"."newsletter_subscriptions" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."order_addresses" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "order_addresses_owner_read" ON "public"."order_addresses" FOR SELECT TO "authenticated" USING ((EXISTS ( SELECT 1
   FROM "public"."orders" "o"
  WHERE (("o"."id" = "order_addresses"."order_id") AND ("o"."customer_id" = "auth"."uid"())))));



CREATE POLICY "order_history_owner_read" ON "public"."order_status_history" FOR SELECT TO "authenticated" USING ((EXISTS ( SELECT 1
   FROM "public"."orders" "o"
  WHERE (("o"."id" = "order_status_history"."order_id") AND ("o"."customer_id" = "auth"."uid"())))));



ALTER TABLE "public"."order_items" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "order_items_owner_read" ON "public"."order_items" FOR SELECT TO "authenticated" USING ((EXISTS ( SELECT 1
   FROM "public"."orders" "o"
  WHERE (("o"."id" = "order_items"."order_id") AND ("o"."customer_id" = "auth"."uid"())))));



ALTER TABLE "public"."order_status_history" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."orders" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "orders_owner_read" ON "public"."orders" FOR SELECT TO "authenticated" USING (("customer_id" = "auth"."uid"()));



CREATE POLICY "own_profile" ON "public"."profiles" FOR SELECT TO "authenticated" USING ((("id" = "auth"."uid"()) OR "private"."is_admin"()));



CREATE POLICY "own_profile_update" ON "public"."profiles" FOR UPDATE TO "authenticated" USING (("id" = "auth"."uid"())) WITH CHECK (("id" = "auth"."uid"()));



CREATE POLICY "own_roles" ON "public"."user_roles" FOR SELECT TO "authenticated" USING ((("user_id" = "auth"."uid"()) OR "private"."is_admin"()));



ALTER TABLE "public"."partner_benefit_configs" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."partner_benefit_requests" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."partner_commissions" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "partner_configs_read" ON "public"."partner_benefit_configs" FOR SELECT TO "authenticated" USING (("private"."is_admin"() OR "private"."is_partner_member"("partner_id")));



CREATE POLICY "partner_coupon_read" ON "public"."coupons" FOR SELECT TO "authenticated" USING ((("partner_id" IS NOT NULL) AND "private"."is_partner_member"("partner_id")));



ALTER TABLE "public"."partner_members" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "partner_members_read" ON "public"."partner_members" FOR SELECT TO "authenticated" USING (("private"."is_admin"() OR ("user_id" = "auth"."uid"())));



CREATE POLICY "partner_requests_read" ON "public"."partner_benefit_requests" FOR SELECT TO "authenticated" USING (("private"."is_admin"() OR "private"."is_partner_member"("partner_id")));



ALTER TABLE "public"."partner_transactions" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."partner_wallets" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."partner_withdrawals" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."partners" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "partners_read" ON "public"."partners" FOR SELECT TO "authenticated" USING (("private"."is_admin"() OR "private"."is_partner_member"("id")));



ALTER TABLE "public"."payment_events" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."payments" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "payments_owner_read" ON "public"."payments" FOR SELECT TO "authenticated" USING (("private"."is_admin"() OR (EXISTS ( SELECT 1
   FROM "public"."orders" "o"
  WHERE (("o"."id" = "payments"."order_id") AND ("o"."customer_id" = "auth"."uid"()))))));



ALTER TABLE "public"."product_costs" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."product_images" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."product_variants" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."products" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."profiles" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."promotions" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "promotions_admin_read" ON "public"."promotions" FOR SELECT TO "authenticated" USING ("private"."is_admin"());



CREATE POLICY "public_active" ON "public"."brands" FOR SELECT TO "authenticated", "anon" USING (("active" = true));



CREATE POLICY "public_active" ON "public"."categories" FOR SELECT TO "authenticated", "anon" USING (("active" = true));



CREATE POLICY "public_active" ON "public"."manufacturers" FOR SELECT TO "authenticated", "anon" USING (("active" = true));



CREATE POLICY "public_active" ON "public"."products" FOR SELECT TO "authenticated", "anon" USING (("active" = true));



CREATE POLICY "public_images" ON "public"."product_images" FOR SELECT TO "authenticated", "anon" USING ((EXISTS ( SELECT 1
   FROM "public"."products" "p"
  WHERE (("p"."id" = "product_images"."product_id") AND ("p"."active" = true)))));



CREATE POLICY "public_variants" ON "public"."product_variants" FOR SELECT TO "authenticated", "anon" USING ((("active" = true) AND (EXISTS ( SELECT 1
   FROM "public"."products" "p"
  WHERE (("p"."id" = "product_variants"."product_id") AND ("p"."active" = true))))));



ALTER TABLE "public"."refunds" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "refunds_admin_read" ON "public"."refunds" FOR SELECT TO "authenticated" USING ("private"."is_admin"());



ALTER TABLE "public"."reviews" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "reviews_admin_read" ON "public"."reviews" FOR SELECT TO "authenticated" USING ("private"."is_admin"());



CREATE POLICY "reviews_public_read" ON "public"."reviews" FOR SELECT TO "authenticated", "anon" USING ((("status" = 'approved'::"text") AND (EXISTS ( SELECT 1
   FROM "public"."products" "p"
  WHERE (("p"."id" = "reviews"."product_id") AND ("p"."active" = true))))));



CREATE POLICY "settings_public_read" ON "public"."store_settings" FOR SELECT TO "authenticated", "anon" USING (("is_public" = true));



ALTER TABLE "public"."shipments" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "shipments_owner" ON "public"."shipments" FOR SELECT TO "authenticated" USING (("private"."is_admin"() OR (EXISTS ( SELECT 1
   FROM "public"."orders" "o"
  WHERE (("o"."id" = "shipments"."order_id") AND ("o"."customer_id" = "auth"."uid"()))))));



ALTER TABLE "public"."shipping_quotes" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "shipping_quotes_owner" ON "public"."shipping_quotes" FOR SELECT TO "authenticated" USING ((("user_id" = "auth"."uid"()) OR "private"."is_admin"()));



ALTER TABLE "public"."stock_reservations" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."store_settings" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."tracking_events" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "tracking_events_owner" ON "public"."tracking_events" FOR SELECT TO "authenticated" USING (("private"."is_admin"() OR (EXISTS ( SELECT 1
   FROM ("public"."shipments" "s"
     JOIN "public"."orders" "o" ON (("o"."id" = "s"."order_id")))
  WHERE (("s"."id" = "tracking_events"."shipment_id") AND ("o"."customer_id" = "auth"."uid"()))))));



CREATE POLICY "transactions_partner_read" ON "public"."partner_transactions" FOR SELECT TO "authenticated" USING (("private"."is_admin"() OR (EXISTS ( SELECT 1
   FROM "public"."partner_wallets" "w"
  WHERE (("w"."id" = "partner_transactions"."wallet_id") AND "private"."is_partner_member"("w"."partner_id"))))));



ALTER TABLE "public"."user_roles" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "wallets_partner_read" ON "public"."partner_wallets" FOR SELECT TO "authenticated" USING (("private"."is_admin"() OR "private"."is_partner_member"("partner_id")));



ALTER TABLE "public"."webhook_events" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "withdrawals_partner_read" ON "public"."partner_withdrawals" FOR SELECT TO "authenticated" USING (("private"."is_admin"() OR "private"."is_partner_member"("partner_id")));



GRANT USAGE ON SCHEMA "private" TO "authenticated";



GRANT USAGE ON SCHEMA "public" TO "postgres";
GRANT USAGE ON SCHEMA "public" TO "anon";
GRANT USAGE ON SCHEMA "public" TO "authenticated";
GRANT USAGE ON SCHEMA "public" TO "service_role";



REVOKE ALL ON FUNCTION "private"."is_admin"() FROM PUBLIC;
GRANT ALL ON FUNCTION "private"."is_admin"() TO "authenticated";



REVOKE ALL ON FUNCTION "private"."is_partner_member"("p_partner_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "private"."is_partner_member"("p_partner_id" "uuid") TO "authenticated";



REVOKE ALL ON FUNCTION "private"."new_profile"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."prevent_ledger_change"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."touch_updated_at"() FROM PUBLIC;



GRANT ALL ON TABLE "public"."addresses" TO "service_role";
GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE "public"."addresses" TO "authenticated";



GRANT ALL ON TABLE "public"."audit_logs" TO "service_role";



GRANT ALL ON TABLE "public"."banners" TO "service_role";
GRANT SELECT ON TABLE "public"."banners" TO "anon";
GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE "public"."banners" TO "authenticated";



GRANT ALL ON TABLE "public"."brands" TO "service_role";
GRANT SELECT ON TABLE "public"."brands" TO "anon";
GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE "public"."brands" TO "authenticated";



GRANT ALL ON TABLE "public"."cart_items" TO "service_role";
GRANT SELECT ON TABLE "public"."cart_items" TO "authenticated";



GRANT ALL ON TABLE "public"."carts" TO "service_role";
GRANT SELECT ON TABLE "public"."carts" TO "authenticated";



GRANT ALL ON TABLE "public"."categories" TO "service_role";
GRANT SELECT ON TABLE "public"."categories" TO "anon";
GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE "public"."categories" TO "authenticated";



GRANT ALL ON TABLE "public"."coupon_brands" TO "service_role";
GRANT SELECT ON TABLE "public"."coupon_brands" TO "authenticated";



GRANT ALL ON TABLE "public"."coupon_categories" TO "service_role";
GRANT SELECT ON TABLE "public"."coupon_categories" TO "authenticated";



GRANT ALL ON TABLE "public"."coupon_products" TO "service_role";
GRANT SELECT ON TABLE "public"."coupon_products" TO "authenticated";



GRANT ALL ON TABLE "public"."coupon_usages" TO "service_role";
GRANT SELECT ON TABLE "public"."coupon_usages" TO "authenticated";



GRANT ALL ON TABLE "public"."coupons" TO "service_role";
GRANT SELECT ON TABLE "public"."coupons" TO "authenticated";



GRANT ALL ON TABLE "public"."favorites" TO "service_role";
GRANT SELECT,INSERT,DELETE ON TABLE "public"."favorites" TO "authenticated";



GRANT ALL ON TABLE "public"."home_sections" TO "service_role";
GRANT SELECT ON TABLE "public"."home_sections" TO "anon";
GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE "public"."home_sections" TO "authenticated";



GRANT ALL ON TABLE "public"."institutional_pages" TO "service_role";
GRANT SELECT ON TABLE "public"."institutional_pages" TO "anon";
GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE "public"."institutional_pages" TO "authenticated";



GRANT ALL ON TABLE "public"."inventory" TO "service_role";
GRANT SELECT ON TABLE "public"."inventory" TO "authenticated";



GRANT ALL ON TABLE "public"."inventory_batches" TO "service_role";
GRANT SELECT ON TABLE "public"."inventory_batches" TO "authenticated";



GRANT ALL ON TABLE "public"."inventory_movements" TO "service_role";
GRANT SELECT ON TABLE "public"."inventory_movements" TO "authenticated";



GRANT ALL ON TABLE "public"."manufacturers" TO "service_role";
GRANT SELECT ON TABLE "public"."manufacturers" TO "anon";
GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE "public"."manufacturers" TO "authenticated";



GRANT ALL ON TABLE "public"."newsletter_subscriptions" TO "service_role";
GRANT SELECT ON TABLE "public"."newsletter_subscriptions" TO "authenticated";



GRANT ALL ON TABLE "public"."order_addresses" TO "service_role";
GRANT SELECT ON TABLE "public"."order_addresses" TO "authenticated";



GRANT ALL ON TABLE "public"."order_items" TO "service_role";
GRANT SELECT ON TABLE "public"."order_items" TO "authenticated";



GRANT ALL ON TABLE "public"."order_status_history" TO "service_role";
GRANT SELECT ON TABLE "public"."order_status_history" TO "authenticated";



GRANT ALL ON TABLE "public"."orders" TO "service_role";
GRANT SELECT ON TABLE "public"."orders" TO "authenticated";



GRANT ALL ON SEQUENCE "public"."orders_order_number_seq" TO "anon";
GRANT ALL ON SEQUENCE "public"."orders_order_number_seq" TO "authenticated";
GRANT ALL ON SEQUENCE "public"."orders_order_number_seq" TO "service_role";



GRANT ALL ON TABLE "public"."partner_benefit_configs" TO "service_role";
GRANT SELECT ON TABLE "public"."partner_benefit_configs" TO "authenticated";



GRANT ALL ON TABLE "public"."partner_benefit_requests" TO "service_role";
GRANT SELECT ON TABLE "public"."partner_benefit_requests" TO "authenticated";



GRANT ALL ON TABLE "public"."partner_commissions" TO "service_role";
GRANT SELECT ON TABLE "public"."partner_commissions" TO "authenticated";



GRANT ALL ON TABLE "public"."partner_members" TO "service_role";
GRANT SELECT ON TABLE "public"."partner_members" TO "authenticated";



GRANT ALL ON TABLE "public"."partner_transactions" TO "service_role";
GRANT SELECT ON TABLE "public"."partner_transactions" TO "authenticated";



GRANT ALL ON TABLE "public"."partner_wallets" TO "service_role";
GRANT SELECT ON TABLE "public"."partner_wallets" TO "authenticated";



GRANT ALL ON TABLE "public"."partner_wallet_balances" TO "service_role";
GRANT SELECT ON TABLE "public"."partner_wallet_balances" TO "authenticated";



GRANT ALL ON TABLE "public"."partner_withdrawals" TO "service_role";



GRANT SELECT("id") ON TABLE "public"."partner_withdrawals" TO "authenticated";



GRANT SELECT("wallet_id") ON TABLE "public"."partner_withdrawals" TO "authenticated";



GRANT SELECT("partner_id") ON TABLE "public"."partner_withdrawals" TO "authenticated";



GRANT SELECT("amount_cents") ON TABLE "public"."partner_withdrawals" TO "authenticated";



GRANT SELECT("payout_method") ON TABLE "public"."partner_withdrawals" TO "authenticated";



GRANT SELECT("status") ON TABLE "public"."partner_withdrawals" TO "authenticated";



GRANT SELECT("rejection_reason") ON TABLE "public"."partner_withdrawals" TO "authenticated";



GRANT SELECT("reviewed_at") ON TABLE "public"."partner_withdrawals" TO "authenticated";



GRANT SELECT("paid_at") ON TABLE "public"."partner_withdrawals" TO "authenticated";



GRANT SELECT("created_at") ON TABLE "public"."partner_withdrawals" TO "authenticated";



GRANT ALL ON TABLE "public"."partners" TO "service_role";
GRANT SELECT ON TABLE "public"."partners" TO "authenticated";



GRANT ALL ON TABLE "public"."payment_events" TO "service_role";



GRANT ALL ON TABLE "public"."payments" TO "service_role";



GRANT SELECT("id") ON TABLE "public"."payments" TO "authenticated";



GRANT SELECT("order_id") ON TABLE "public"."payments" TO "authenticated";



GRANT SELECT("provider") ON TABLE "public"."payments" TO "authenticated";



GRANT SELECT("payment_method") ON TABLE "public"."payments" TO "authenticated";



GRANT SELECT("status") ON TABLE "public"."payments" TO "authenticated";



GRANT SELECT("currency") ON TABLE "public"."payments" TO "authenticated";



GRANT SELECT("amount_cents") ON TABLE "public"."payments" TO "authenticated";



GRANT SELECT("installments") ON TABLE "public"."payments" TO "authenticated";



GRANT SELECT("payment_url") ON TABLE "public"."payments" TO "authenticated";



GRANT SELECT("boleto_url") ON TABLE "public"."payments" TO "authenticated";



GRANT SELECT("boleto_barcode") ON TABLE "public"."payments" TO "authenticated";



GRANT SELECT("pix_copy_paste") ON TABLE "public"."payments" TO "authenticated";



GRANT SELECT("pix_expires_at") ON TABLE "public"."payments" TO "authenticated";



GRANT SELECT("card_brand") ON TABLE "public"."payments" TO "authenticated";



GRANT SELECT("card_last_four") ON TABLE "public"."payments" TO "authenticated";



GRANT SELECT("due_at") ON TABLE "public"."payments" TO "authenticated";



GRANT SELECT("paid_at") ON TABLE "public"."payments" TO "authenticated";



GRANT SELECT("created_at") ON TABLE "public"."payments" TO "authenticated";



GRANT ALL ON TABLE "public"."product_costs" TO "service_role";
GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE "public"."product_costs" TO "authenticated";



GRANT ALL ON TABLE "public"."product_images" TO "service_role";
GRANT SELECT ON TABLE "public"."product_images" TO "anon";
GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE "public"."product_images" TO "authenticated";



GRANT ALL ON TABLE "public"."product_variants" TO "service_role";
GRANT SELECT ON TABLE "public"."product_variants" TO "anon";
GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE "public"."product_variants" TO "authenticated";



GRANT ALL ON TABLE "public"."products" TO "service_role";
GRANT SELECT ON TABLE "public"."products" TO "anon";
GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE "public"."products" TO "authenticated";



GRANT ALL ON TABLE "public"."profiles" TO "service_role";
GRANT SELECT ON TABLE "public"."profiles" TO "authenticated";



GRANT UPDATE("full_name") ON TABLE "public"."profiles" TO "authenticated";



GRANT UPDATE("phone") ON TABLE "public"."profiles" TO "authenticated";



GRANT ALL ON TABLE "public"."promotions" TO "service_role";
GRANT SELECT ON TABLE "public"."promotions" TO "authenticated";



GRANT ALL ON TABLE "public"."refunds" TO "service_role";
GRANT SELECT ON TABLE "public"."refunds" TO "authenticated";



GRANT ALL ON TABLE "public"."reviews" TO "service_role";



GRANT SELECT("id") ON TABLE "public"."reviews" TO "anon";
GRANT SELECT("id") ON TABLE "public"."reviews" TO "authenticated";



GRANT SELECT("product_id") ON TABLE "public"."reviews" TO "anon";
GRANT SELECT("product_id") ON TABLE "public"."reviews" TO "authenticated";



GRANT SELECT("rating") ON TABLE "public"."reviews" TO "anon";
GRANT SELECT("rating") ON TABLE "public"."reviews" TO "authenticated";



GRANT SELECT("title") ON TABLE "public"."reviews" TO "anon";
GRANT SELECT("title") ON TABLE "public"."reviews" TO "authenticated";



GRANT SELECT("comment") ON TABLE "public"."reviews" TO "anon";
GRANT SELECT("comment") ON TABLE "public"."reviews" TO "authenticated";



GRANT SELECT("display_name") ON TABLE "public"."reviews" TO "anon";
GRANT SELECT("display_name") ON TABLE "public"."reviews" TO "authenticated";



GRANT SELECT("verified_purchase") ON TABLE "public"."reviews" TO "anon";
GRANT SELECT("verified_purchase") ON TABLE "public"."reviews" TO "authenticated";



GRANT SELECT("status") ON TABLE "public"."reviews" TO "anon";
GRANT SELECT("status") ON TABLE "public"."reviews" TO "authenticated";



GRANT SELECT("created_at") ON TABLE "public"."reviews" TO "anon";
GRANT SELECT("created_at") ON TABLE "public"."reviews" TO "authenticated";



GRANT ALL ON TABLE "public"."shipments" TO "service_role";



GRANT SELECT("id") ON TABLE "public"."shipments" TO "authenticated";



GRANT SELECT("order_id") ON TABLE "public"."shipments" TO "authenticated";



GRANT SELECT("provider") ON TABLE "public"."shipments" TO "authenticated";



GRANT SELECT("service_name") ON TABLE "public"."shipments" TO "authenticated";



GRANT SELECT("tracking_code") ON TABLE "public"."shipments" TO "authenticated";



GRANT SELECT("tracking_url") ON TABLE "public"."shipments" TO "authenticated";



GRANT SELECT("charged_shipping_cents") ON TABLE "public"."shipments" TO "authenticated";



GRANT SELECT("status") ON TABLE "public"."shipments" TO "authenticated";



GRANT SELECT("estimated_delivery_at") ON TABLE "public"."shipments" TO "authenticated";



GRANT SELECT("shipped_at") ON TABLE "public"."shipments" TO "authenticated";



GRANT SELECT("delivered_at") ON TABLE "public"."shipments" TO "authenticated";



GRANT SELECT("created_at") ON TABLE "public"."shipments" TO "authenticated";



GRANT ALL ON TABLE "public"."shipping_quotes" TO "service_role";
GRANT SELECT ON TABLE "public"."shipping_quotes" TO "authenticated";



GRANT ALL ON TABLE "public"."stock_reservations" TO "service_role";
GRANT SELECT ON TABLE "public"."stock_reservations" TO "authenticated";



GRANT ALL ON TABLE "public"."store_settings" TO "service_role";
GRANT SELECT ON TABLE "public"."store_settings" TO "anon";
GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE "public"."store_settings" TO "authenticated";



GRANT ALL ON TABLE "public"."tracking_events" TO "service_role";
GRANT SELECT ON TABLE "public"."tracking_events" TO "authenticated";



GRANT ALL ON TABLE "public"."user_roles" TO "service_role";
GRANT SELECT ON TABLE "public"."user_roles" TO "authenticated";



GRANT ALL ON TABLE "public"."webhook_events" TO "service_role";



ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "service_role";






ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "service_role";






ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "service_role";








-- Captured separately from the auth schema (not included in the public/private dump):
-- every new auth user receives a profile row and the "customer" role.
CREATE OR REPLACE TRIGGER "pura_forca_new_user" AFTER INSERT ON "auth"."users" FOR EACH ROW EXECUTE FUNCTION "private"."new_profile"();

-- Storage (captured from the storage schema; buckets are configuration, not customer data).
INSERT INTO "storage"."buckets" ("id", "name", "public", "file_size_limit", "allowed_mime_types") VALUES
  ('products', 'products', true, 5242880, '{image/jpeg,image/png,image/webp}'),
  ('banners', 'banners', true, 10485760, '{image/jpeg,image/png,image/webp}'),
  ('brands', 'brands', true, 2097152, '{image/jpeg,image/png,image/webp}'),
  ('categories', 'categories', true, 2097152, '{image/jpeg,image/png,image/webp}'),
  ('private-documents', 'private-documents', false, 10485760, '{application/pdf,image/jpeg,image/png,image/webp}')
ON CONFLICT ("id") DO NOTHING;

CREATE POLICY "pura_forca_public_media_read" ON "storage"."objects" FOR SELECT TO "authenticated", "anon" USING (("bucket_id" = ANY (ARRAY['products'::"text", 'banners'::"text", 'brands'::"text", 'categories'::"text"])));
CREATE POLICY "pura_forca_admin_documents_read" ON "storage"."objects" FOR SELECT TO "authenticated" USING ((("bucket_id" = 'private-documents'::"text") AND "private"."is_admin"()));
CREATE POLICY "pura_forca_admin_media_insert" ON "storage"."objects" FOR INSERT TO "authenticated" WITH CHECK ((("bucket_id" = ANY (ARRAY['products'::"text", 'banners'::"text", 'brands'::"text", 'categories'::"text", 'private-documents'::"text"])) AND "private"."is_admin"()));
CREATE POLICY "pura_forca_admin_media_update" ON "storage"."objects" FOR UPDATE TO "authenticated" USING ((("bucket_id" = ANY (ARRAY['products'::"text", 'banners'::"text", 'brands'::"text", 'categories'::"text", 'private-documents'::"text"])) AND "private"."is_admin"())) WITH CHECK ((("bucket_id" = ANY (ARRAY['products'::"text", 'banners'::"text", 'brands'::"text", 'categories'::"text", 'private-documents'::"text"])) AND "private"."is_admin"()));
CREATE POLICY "pura_forca_admin_media_delete" ON "storage"."objects" FOR DELETE TO "authenticated" USING ((("bucket_id" = ANY (ARRAY['products'::"text", 'banners'::"text", 'brands'::"text", 'categories'::"text", 'private-documents'::"text"])) AND "private"."is_admin"()));
