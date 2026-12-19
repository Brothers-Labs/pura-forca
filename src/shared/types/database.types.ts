export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.18"
  }
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      addresses: {
        Row: {
          city: string
          complement: string | null
          country: string
          created_at: string
          id: string
          is_default: boolean
          label: string
          neighborhood: string
          number: string
          postal_code: string
          recipient_name: string
          state: string
          street: string
          updated_at: string
          user_id: string
        }
        Insert: {
          city: string
          complement?: string | null
          country?: string
          created_at?: string
          id?: string
          is_default?: boolean
          label?: string
          neighborhood: string
          number: string
          postal_code: string
          recipient_name: string
          state: string
          street: string
          updated_at?: string
          user_id: string
        }
        Update: {
          city?: string
          complement?: string | null
          country?: string
          created_at?: string
          id?: string
          is_default?: boolean
          label?: string
          neighborhood?: string
          number?: string
          postal_code?: string
          recipient_name?: string
          state?: string
          street?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "addresses_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_logs: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          entity_id: string | null
          entity_type: string
          id: string
          metadata: Json
          new_values: Json | null
          old_values: Json | null
          request_id: string | null
        }
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          entity_id?: string | null
          entity_type: string
          id?: string
          metadata?: Json
          new_values?: Json | null
          old_values?: Json | null
          request_id?: string | null
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          entity_id?: string | null
          entity_type?: string
          id?: string
          metadata?: Json
          new_values?: Json | null
          old_values?: Json | null
          request_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "audit_logs_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      banners: {
        Row: {
          action_target: string | null
          action_type: string
          active: boolean
          button_label: string | null
          created_at: string
          desktop_image_url: string
          expires_at: string | null
          id: string
          mobile_image_url: string | null
          name: string
          placement: string
          position: number
          settings: Json
          starts_at: string | null
          subtitle: string | null
          title: string | null
          updated_at: string
        }
        Insert: {
          action_target?: string | null
          action_type?: string
          active?: boolean
          button_label?: string | null
          created_at?: string
          desktop_image_url: string
          expires_at?: string | null
          id?: string
          mobile_image_url?: string | null
          name: string
          placement?: string
          position?: number
          settings?: Json
          starts_at?: string | null
          subtitle?: string | null
          title?: string | null
          updated_at?: string
        }
        Update: {
          action_target?: string | null
          action_type?: string
          active?: boolean
          button_label?: string | null
          created_at?: string
          desktop_image_url?: string
          expires_at?: string | null
          id?: string
          mobile_image_url?: string | null
          name?: string
          placement?: string
          position?: number
          settings?: Json
          starts_at?: string | null
          subtitle?: string | null
          title?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      brands: {
        Row: {
          active: boolean
          id: string
          logo_url: string | null
          manufacturer_id: string | null
          name: string
          slug: string
        }
        Insert: {
          active?: boolean
          id?: string
          logo_url?: string | null
          manufacturer_id?: string | null
          name: string
          slug: string
        }
        Update: {
          active?: boolean
          id?: string
          logo_url?: string | null
          manufacturer_id?: string | null
          name?: string
          slug?: string
        }
        Relationships: [
          {
            foreignKeyName: "brands_manufacturer_id_fkey"
            columns: ["manufacturer_id"]
            isOneToOne: false
            referencedRelation: "manufacturers"
            referencedColumns: ["id"]
          },
        ]
      }
      cart_items: {
        Row: {
          cart_id: string
          created_at: string
          id: string
          quantity: number
          updated_at: string
          variant_id: string
        }
        Insert: {
          cart_id: string
          created_at?: string
          id?: string
          quantity?: number
          updated_at?: string
          variant_id: string
        }
        Update: {
          cart_id?: string
          created_at?: string
          id?: string
          quantity?: number
          updated_at?: string
          variant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "cart_items_cart_id_fkey"
            columns: ["cart_id"]
            isOneToOne: false
            referencedRelation: "carts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cart_items_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      carts: {
        Row: {
          coupon_code: string | null
          created_at: string
          currency: string
          id: string
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          coupon_code?: string | null
          created_at?: string
          currency?: string
          id?: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          coupon_code?: string | null
          created_at?: string
          currency?: string
          id?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "carts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      categories: {
        Row: {
          active: boolean
          description: string | null
          id: string
          image_url: string | null
          name: string
          parent_id: string | null
          position: number
          slug: string
        }
        Insert: {
          active?: boolean
          description?: string | null
          id?: string
          image_url?: string | null
          name: string
          parent_id?: string | null
          position?: number
          slug: string
        }
        Update: {
          active?: boolean
          description?: string | null
          id?: string
          image_url?: string | null
          name?: string
          parent_id?: string | null
          position?: number
          slug?: string
        }
        Relationships: [
          {
            foreignKeyName: "categories_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      coupon_brands: {
        Row: {
          brand_id: string
          coupon_id: string
        }
        Insert: {
          brand_id: string
          coupon_id: string
        }
        Update: {
          brand_id?: string
          coupon_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "coupon_brands_brand_id_fkey"
            columns: ["brand_id"]
            isOneToOne: false
            referencedRelation: "brands"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "coupon_brands_coupon_id_fkey"
            columns: ["coupon_id"]
            isOneToOne: false
            referencedRelation: "coupons"
            referencedColumns: ["id"]
          },
        ]
      }
      coupon_categories: {
        Row: {
          category_id: string
          coupon_id: string
        }
        Insert: {
          category_id: string
          coupon_id: string
        }
        Update: {
          category_id?: string
          coupon_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "coupon_categories_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "coupon_categories_coupon_id_fkey"
            columns: ["coupon_id"]
            isOneToOne: false
            referencedRelation: "coupons"
            referencedColumns: ["id"]
          },
        ]
      }
      coupon_products: {
        Row: {
          coupon_id: string
          product_id: string
        }
        Insert: {
          coupon_id: string
          product_id: string
        }
        Update: {
          coupon_id?: string
          product_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "coupon_products_coupon_id_fkey"
            columns: ["coupon_id"]
            isOneToOne: false
            referencedRelation: "coupons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "coupon_products_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      coupon_usages: {
        Row: {
          coupon_id: string
          created_at: string
          customer_id: string
          discount_cents: number
          id: string
          order_id: string
          status: string
        }
        Insert: {
          coupon_id: string
          created_at?: string
          customer_id: string
          discount_cents?: number
          id?: string
          order_id: string
          status?: string
        }
        Update: {
          coupon_id?: string
          created_at?: string
          customer_id?: string
          discount_cents?: number
          id?: string
          order_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "coupon_usages_coupon_id_fkey"
            columns: ["coupon_id"]
            isOneToOne: false
            referencedRelation: "coupons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "coupon_usages_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "coupon_usages_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      coupons: {
        Row: {
          active: boolean
          code: string
          created_at: string
          description: string | null
          discount_cents: number
          discount_percentage: number
          discount_type: string
          expires_at: string | null
          first_purchase_only: boolean
          id: string
          maximum_discount_cents: number | null
          minimum_order_cents: number
          name: string
          partner_id: string | null
          sales_channel: string
          stackable: boolean
          starts_at: string | null
          updated_at: string
          usage_limit: number | null
          usage_limit_per_customer: number | null
        }
        Insert: {
          active?: boolean
          code: string
          created_at?: string
          description?: string | null
          discount_cents?: number
          discount_percentage?: number
          discount_type: string
          expires_at?: string | null
          first_purchase_only?: boolean
          id?: string
          maximum_discount_cents?: number | null
          minimum_order_cents?: number
          name: string
          partner_id?: string | null
          sales_channel?: string
          stackable?: boolean
          starts_at?: string | null
          updated_at?: string
          usage_limit?: number | null
          usage_limit_per_customer?: number | null
        }
        Update: {
          active?: boolean
          code?: string
          created_at?: string
          description?: string | null
          discount_cents?: number
          discount_percentage?: number
          discount_type?: string
          expires_at?: string | null
          first_purchase_only?: boolean
          id?: string
          maximum_discount_cents?: number | null
          minimum_order_cents?: number
          name?: string
          partner_id?: string | null
          sales_channel?: string
          stackable?: boolean
          starts_at?: string | null
          updated_at?: string
          usage_limit?: number | null
          usage_limit_per_customer?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "coupons_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners"
            referencedColumns: ["id"]
          },
        ]
      }
      customer_contacts: {
        Row: {
          cpf: string | null
          created_at: string
          customer_id: string | null
          email: string | null
          id: string
          last_whatsapp_order_at: string | null
          name: string | null
          phone: string | null
          updated_at: string
          whatsapp_orders_count: number
        }
        Insert: {
          cpf: string | null
          created_at?: string
          customer_id?: string | null
          email?: string | null
          id?: string
          last_whatsapp_order_at?: string | null
          name?: string | null
          phone?: string | null
          updated_at?: string
          whatsapp_orders_count?: number
        }
        Update: {
          cpf?: string | null
          created_at?: string
          customer_id?: string | null
          email?: string | null
          id?: string
          last_whatsapp_order_at?: string | null
          name?: string | null
          phone?: string | null
          updated_at?: string
          whatsapp_orders_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "customer_contacts_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      favorites: {
        Row: {
          created_at: string
          product_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          product_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          product_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "favorites_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "favorites_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      home_sections: {
        Row: {
          active: boolean
          created_at: string
          id: string
          position: number
          section_key: string
          section_type: string
          settings: Json
          subtitle: string | null
          title: string | null
          updated_at: string
        }
        Insert: {
          active?: boolean
          created_at?: string
          id?: string
          position?: number
          section_key: string
          section_type: string
          settings?: Json
          subtitle?: string | null
          title?: string | null
          updated_at?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          id?: string
          position?: number
          section_key?: string
          section_type?: string
          settings?: Json
          subtitle?: string | null
          title?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      institutional_pages: {
        Row: {
          active: boolean
          content: string
          content_format: string
          created_at: string
          id: string
          published_at: string | null
          seo_description: string | null
          seo_title: string | null
          slug: string
          title: string
          updated_at: string
        }
        Insert: {
          active?: boolean
          content: string
          content_format?: string
          created_at?: string
          id?: string
          published_at?: string | null
          seo_description?: string | null
          seo_title?: string | null
          slug: string
          title: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          content?: string
          content_format?: string
          created_at?: string
          id?: string
          published_at?: string | null
          seo_description?: string | null
          seo_title?: string | null
          slug?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      inventory: {
        Row: {
          on_hand: number
          reserved: number
          updated_at: string
          variant_id: string
        }
        Insert: {
          on_hand?: number
          reserved?: number
          updated_at?: string
          variant_id: string
        }
        Update: {
          on_hand?: number
          reserved?: number
          updated_at?: string
          variant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "inventory_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: true
            referencedRelation: "product_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      inventory_batches: {
        Row: {
          created_at: string
          expires_on: string | null
          id: string
          lot_code: string
          quantity: number
          variant_id: string
        }
        Insert: {
          created_at?: string
          expires_on?: string | null
          id?: string
          lot_code: string
          quantity?: number
          variant_id: string
        }
        Update: {
          created_at?: string
          expires_on?: string | null
          id?: string
          lot_code?: string
          quantity?: number
          variant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "inventory_batches_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      inventory_movements: {
        Row: {
          batch_id: string | null
          created_at: string
          id: string
          quantity_delta: number
          reason: string
          variant_id: string
        }
        Insert: {
          batch_id?: string | null
          created_at?: string
          id?: string
          quantity_delta: number
          reason: string
          variant_id: string
        }
        Update: {
          batch_id?: string | null
          created_at?: string
          id?: string
          quantity_delta?: number
          reason?: string
          variant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "inventory_movements_batch_id_fkey"
            columns: ["batch_id"]
            isOneToOne: false
            referencedRelation: "inventory_batches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventory_movements_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      manufacturers: {
        Row: {
          active: boolean
          id: string
          name: string
          website_url: string | null
        }
        Insert: {
          active?: boolean
          id?: string
          name: string
          website_url?: string | null
        }
        Update: {
          active?: boolean
          id?: string
          name?: string
          website_url?: string | null
        }
        Relationships: []
      }
      newsletter_subscriptions: {
        Row: {
          confirmed_at: string | null
          consent_at: string | null
          consent_version: string | null
          created_at: string
          email: string
          id: string
          source: string | null
          status: string
          unsubscribed_at: string | null
          updated_at: string
          user_id: string | null
        }
        Insert: {
          confirmed_at?: string | null
          consent_at?: string | null
          consent_version?: string | null
          created_at?: string
          email: string
          id?: string
          source?: string | null
          status?: string
          unsubscribed_at?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          confirmed_at?: string | null
          consent_at?: string | null
          consent_version?: string | null
          created_at?: string
          email?: string
          id?: string
          source?: string | null
          status?: string
          unsubscribed_at?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "newsletter_subscriptions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      order_addresses: {
        Row: {
          address_type: string
          city: string
          complement: string | null
          country: string
          id: string
          neighborhood: string
          number: string
          order_id: string
          postal_code: string
          recipient_name: string
          state: string
          street: string
        }
        Insert: {
          address_type?: string
          city: string
          complement?: string | null
          country?: string
          id?: string
          neighborhood: string
          number: string
          order_id: string
          postal_code: string
          recipient_name: string
          state: string
          street: string
        }
        Update: {
          address_type?: string
          city?: string
          complement?: string | null
          country?: string
          id?: string
          neighborhood?: string
          number?: string
          order_id?: string
          postal_code?: string
          recipient_name?: string
          state?: string
          street?: string
        }
        Relationships: [
          {
            foreignKeyName: "order_addresses_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      order_items: {
        Row: {
          created_at: string
          discount_cents: number
          id: string
          image_url: string | null
          order_id: string
          product_id: string | null
          product_name: string
          quantity: number
          sku: string
          total_cents: number
          unit_price_cents: number
          variant_id: string | null
          variant_name: string | null
        }
        Insert: {
          created_at?: string
          discount_cents?: number
          id?: string
          image_url?: string | null
          order_id: string
          product_id?: string | null
          product_name: string
          quantity: number
          sku: string
          total_cents: number
          unit_price_cents: number
          variant_id?: string | null
          variant_name?: string | null
        }
        Update: {
          created_at?: string
          discount_cents?: number
          id?: string
          image_url?: string | null
          order_id?: string
          product_id?: string | null
          product_name?: string
          quantity?: number
          sku?: string
          total_cents?: number
          unit_price_cents?: number
          variant_id?: string | null
          variant_name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      order_status_history: {
        Row: {
          changed_by: string | null
          created_at: string
          id: string
          new_status: string
          order_id: string
          previous_status: string | null
        }
        Insert: {
          changed_by?: string | null
          created_at?: string
          id?: string
          new_status: string
          order_id: string
          previous_status?: string | null
        }
        Update: {
          changed_by?: string | null
          created_at?: string
          id?: string
          new_status?: string
          order_id?: string
          previous_status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "order_status_history_changed_by_fkey"
            columns: ["changed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_status_history_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          cancelled_at: string | null
          cart_id: string | null
          coupon_code: string | null
          coupon_id: string | null
          created_at: string
          currency: string
          customer_id: string
          customer_notes: string | null
          discount_cents: number
          id: string
          idempotency_key: string
          message_context: Json | null
          order_number: number
          paid_at: string | null
          partner_id: string | null
          shipping_cents: number
          status: string
          subtotal_cents: number
          total_cents: number
          updated_at: string
        }
        Insert: {
          cancelled_at?: string | null
          cart_id?: string | null
          coupon_code?: string | null
          coupon_id?: string | null
          created_at?: string
          currency?: string
          customer_id: string
          customer_notes?: string | null
          discount_cents?: number
          id?: string
          idempotency_key: string
          order_number?: never
          paid_at?: string | null
          partner_id?: string | null
          shipping_cents?: number
          status?: string
          subtotal_cents: number
          total_cents: number
          updated_at?: string
        }
        Update: {
          cancelled_at?: string | null
          cart_id?: string | null
          coupon_code?: string | null
          coupon_id?: string | null
          created_at?: string
          currency?: string
          customer_id?: string
          customer_notes?: string | null
          discount_cents?: number
          id?: string
          idempotency_key?: string
          order_number?: never
          paid_at?: string | null
          partner_id?: string | null
          shipping_cents?: number
          status?: string
          subtotal_cents?: number
          total_cents?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "orders_cart_id_fkey"
            columns: ["cart_id"]
            isOneToOne: false
            referencedRelation: "carts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_coupon_id_fkey"
            columns: ["coupon_id"]
            isOneToOne: false
            referencedRelation: "coupons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners"
            referencedColumns: ["id"]
          },
        ]
      }
      partner_benefit_configs: {
        Row: {
          active: boolean
          benefit_type: string
          commission_percentage: number
          created_at: string
          credit_percentage: number
          discount_percentage: number
          id: string
          partner_id: string
          updated_at: string
        }
        Insert: {
          active?: boolean
          benefit_type: string
          commission_percentage?: number
          created_at?: string
          credit_percentage?: number
          discount_percentage?: number
          id?: string
          partner_id: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          benefit_type?: string
          commission_percentage?: number
          created_at?: string
          credit_percentage?: number
          discount_percentage?: number
          id?: string
          partner_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "partner_benefit_configs_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners"
            referencedColumns: ["id"]
          },
        ]
      }
      partner_benefit_requests: {
        Row: {
          created_at: string
          id: string
          notes: string | null
          partner_id: string
          requested_by: string
          requested_type: string
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
        }
        Insert: {
          created_at?: string
          id?: string
          notes?: string | null
          partner_id: string
          requested_by: string
          requested_type: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
        }
        Update: {
          created_at?: string
          id?: string
          notes?: string | null
          partner_id?: string
          requested_by?: string
          requested_type?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "partner_benefit_requests_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_benefit_requests_requested_by_fkey"
            columns: ["requested_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_benefit_requests_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      partner_commissions: {
        Row: {
          amount_cents: number
          approved_at: string | null
          available_at: string | null
          benefit_config_id: string | null
          calculation_base_cents: number
          commission_type: string
          coupon_id: string | null
          created_at: string
          id: string
          order_id: string
          partner_id: string
          percentage: number
          reversed_at: string | null
          reversed_cents: number
          rule_snapshot: Json
          status: string
          updated_at: string
          wallet_id: string
        }
        Insert: {
          amount_cents: number
          approved_at?: string | null
          available_at?: string | null
          benefit_config_id?: string | null
          calculation_base_cents: number
          commission_type: string
          coupon_id?: string | null
          created_at?: string
          id?: string
          order_id: string
          partner_id: string
          percentage: number
          reversed_at?: string | null
          reversed_cents?: number
          rule_snapshot?: Json
          status?: string
          updated_at?: string
          wallet_id: string
        }
        Update: {
          amount_cents?: number
          approved_at?: string | null
          available_at?: string | null
          benefit_config_id?: string | null
          calculation_base_cents?: number
          commission_type?: string
          coupon_id?: string | null
          created_at?: string
          id?: string
          order_id?: string
          partner_id?: string
          percentage?: number
          reversed_at?: string | null
          reversed_cents?: number
          rule_snapshot?: Json
          status?: string
          updated_at?: string
          wallet_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "partner_commissions_benefit_config_id_fkey"
            columns: ["benefit_config_id"]
            isOneToOne: false
            referencedRelation: "partner_benefit_configs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_commissions_coupon_id_fkey"
            columns: ["coupon_id"]
            isOneToOne: false
            referencedRelation: "coupons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_commissions_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_commissions_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_commissions_wallet_id_fkey"
            columns: ["wallet_id"]
            isOneToOne: false
            referencedRelation: "partner_wallet_balances"
            referencedColumns: ["wallet_id"]
          },
          {
            foreignKeyName: "partner_commissions_wallet_id_fkey"
            columns: ["wallet_id"]
            isOneToOne: false
            referencedRelation: "partner_wallets"
            referencedColumns: ["id"]
          },
        ]
      }
      partner_members: {
        Row: {
          active: boolean
          created_at: string
          partner_id: string
          role: string
          user_id: string
        }
        Insert: {
          active?: boolean
          created_at?: string
          partner_id: string
          role?: string
          user_id: string
        }
        Update: {
          active?: boolean
          created_at?: string
          partner_id?: string
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "partner_members_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      partner_transactions: {
        Row: {
          amount_cents: number
          commission_id: string | null
          created_at: string
          created_by: string | null
          description: string
          direction: string
          id: string
          idempotency_key: string
          order_id: string | null
          transaction_type: string
          wallet_id: string
          withdrawal_id: string | null
        }
        Insert: {
          amount_cents: number
          commission_id?: string | null
          created_at?: string
          created_by?: string | null
          description: string
          direction: string
          id?: string
          idempotency_key: string
          order_id?: string | null
          transaction_type: string
          wallet_id: string
          withdrawal_id?: string | null
        }
        Update: {
          amount_cents?: number
          commission_id?: string | null
          created_at?: string
          created_by?: string | null
          description?: string
          direction?: string
          id?: string
          idempotency_key?: string
          order_id?: string | null
          transaction_type?: string
          wallet_id?: string
          withdrawal_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "partner_transactions_commission_id_fkey"
            columns: ["commission_id"]
            isOneToOne: false
            referencedRelation: "partner_commissions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_transactions_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_transactions_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_transactions_wallet_id_fkey"
            columns: ["wallet_id"]
            isOneToOne: false
            referencedRelation: "partner_wallet_balances"
            referencedColumns: ["wallet_id"]
          },
          {
            foreignKeyName: "partner_transactions_wallet_id_fkey"
            columns: ["wallet_id"]
            isOneToOne: false
            referencedRelation: "partner_wallets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_transactions_withdrawal_id_fkey"
            columns: ["withdrawal_id"]
            isOneToOne: false
            referencedRelation: "partner_withdrawals"
            referencedColumns: ["id"]
          },
        ]
      }
      partner_wallets: {
        Row: {
          active: boolean
          created_at: string
          currency: string
          id: string
          partner_id: string
          updated_at: string
          wallet_type: string
        }
        Insert: {
          active?: boolean
          created_at?: string
          currency?: string
          id?: string
          partner_id: string
          updated_at?: string
          wallet_type: string
        }
        Update: {
          active?: boolean
          created_at?: string
          currency?: string
          id?: string
          partner_id?: string
          updated_at?: string
          wallet_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "partner_wallets_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners"
            referencedColumns: ["id"]
          },
        ]
      }
      partner_withdrawals: {
        Row: {
          amount_cents: number
          created_at: string
          external_transfer_id: string | null
          id: string
          idempotency_key: string
          paid_at: string | null
          partner_id: string
          payout_destination_ref: string | null
          payout_method: string
          rejection_reason: string | null
          requested_by: string
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          updated_at: string
          wallet_id: string
        }
        Insert: {
          amount_cents: number
          created_at?: string
          external_transfer_id?: string | null
          id?: string
          idempotency_key: string
          paid_at?: string | null
          partner_id: string
          payout_destination_ref?: string | null
          payout_method?: string
          rejection_reason?: string | null
          requested_by: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          updated_at?: string
          wallet_id: string
        }
        Update: {
          amount_cents?: number
          created_at?: string
          external_transfer_id?: string | null
          id?: string
          idempotency_key?: string
          paid_at?: string | null
          partner_id?: string
          payout_destination_ref?: string | null
          payout_method?: string
          rejection_reason?: string | null
          requested_by?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          updated_at?: string
          wallet_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "partner_withdrawals_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_withdrawals_requested_by_fkey"
            columns: ["requested_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_withdrawals_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_withdrawals_wallet_id_fkey"
            columns: ["wallet_id"]
            isOneToOne: false
            referencedRelation: "partner_wallet_balances"
            referencedColumns: ["wallet_id"]
          },
          {
            foreignKeyName: "partner_withdrawals_wallet_id_fkey"
            columns: ["wallet_id"]
            isOneToOne: false
            referencedRelation: "partner_wallets"
            referencedColumns: ["id"]
          },
        ]
      }
      partners: {
        Row: {
          city: string | null
          created_at: string
          document: string | null
          email: string | null
          id: string
          legal_name: string | null
          logo_url: string | null
          name: string
          partner_type: string
          phone: string | null
          slug: string
          state: string | null
          status: string
          updated_at: string
        }
        Insert: {
          city?: string | null
          created_at?: string
          document?: string | null
          email?: string | null
          id?: string
          legal_name?: string | null
          logo_url?: string | null
          name: string
          partner_type: string
          phone?: string | null
          slug: string
          state?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          city?: string | null
          created_at?: string
          document?: string | null
          email?: string | null
          id?: string
          legal_name?: string | null
          logo_url?: string | null
          name?: string
          partner_type?: string
          phone?: string | null
          slug?: string
          state?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      payment_events: {
        Row: {
          created_at: string
          event_type: string
          id: string
          new_status: string | null
          payload: Json
          payment_id: string
          previous_status: string | null
          provider_event_id: string | null
        }
        Insert: {
          created_at?: string
          event_type: string
          id?: string
          new_status?: string | null
          payload?: Json
          payment_id: string
          previous_status?: string | null
          provider_event_id?: string | null
        }
        Update: {
          created_at?: string
          event_type?: string
          id?: string
          new_status?: string | null
          payload?: Json
          payment_id?: string
          previous_status?: string | null
          provider_event_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "payment_events_payment_id_fkey"
            columns: ["payment_id"]
            isOneToOne: false
            referencedRelation: "payments"
            referencedColumns: ["id"]
          },
        ]
      }
      payments: {
        Row: {
          amount_cents: number
          boleto_barcode: string | null
          boleto_url: string | null
          cancelled_at: string | null
          card_brand: string | null
          card_last_four: string | null
          created_at: string
          currency: string
          due_at: string | null
          failure_code: string | null
          failure_message: string | null
          fee_cents: number
          id: string
          idempotency_key: string
          installments: number
          net_amount_cents: number | null
          order_id: string
          paid_at: string | null
          payment_method: string
          payment_url: string | null
          pix_copy_paste: string | null
          pix_expires_at: string | null
          provider: string
          provider_customer_id: string | null
          provider_payment_id: string | null
          status: string
          updated_at: string
        }
        Insert: {
          amount_cents: number
          boleto_barcode?: string | null
          boleto_url?: string | null
          cancelled_at?: string | null
          card_brand?: string | null
          card_last_four?: string | null
          created_at?: string
          currency?: string
          due_at?: string | null
          failure_code?: string | null
          failure_message?: string | null
          fee_cents?: number
          id?: string
          idempotency_key: string
          installments?: number
          net_amount_cents?: number | null
          order_id: string
          paid_at?: string | null
          payment_method: string
          payment_url?: string | null
          pix_copy_paste?: string | null
          pix_expires_at?: string | null
          provider?: string
          provider_customer_id?: string | null
          provider_payment_id?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          amount_cents?: number
          boleto_barcode?: string | null
          boleto_url?: string | null
          cancelled_at?: string | null
          card_brand?: string | null
          card_last_four?: string | null
          created_at?: string
          currency?: string
          due_at?: string | null
          failure_code?: string | null
          failure_message?: string | null
          fee_cents?: number
          id?: string
          idempotency_key?: string
          installments?: number
          net_amount_cents?: number | null
          order_id?: string
          paid_at?: string | null
          payment_method?: string
          payment_url?: string | null
          pix_copy_paste?: string | null
          pix_expires_at?: string | null
          provider?: string
          provider_customer_id?: string | null
          provider_payment_id?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "payments_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      product_costs: {
        Row: {
          cost_cents: number
          supplier_reference: string | null
          variant_id: string
        }
        Insert: {
          cost_cents: number
          supplier_reference?: string | null
          variant_id: string
        }
        Update: {
          cost_cents?: number
          supplier_reference?: string | null
          variant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_costs_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: true
            referencedRelation: "product_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      product_images: {
        Row: {
          alt: string | null
          id: string
          position: number
          product_id: string
          url: string
        }
        Insert: {
          alt?: string | null
          id?: string
          position?: number
          product_id: string
          url: string
        }
        Update: {
          alt?: string | null
          id?: string
          position?: number
          product_id?: string
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_images_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      product_variants: {
        Row: {
          active: boolean
          attributes: Json
          compare_at_price_cents: number | null
          height_cm: number | null
          id: string
          length_cm: number | null
          name: string
          price_cents: number
          product_id: string
          sku: string
          weight_grams: number
          width_cm: number | null
        }
        Insert: {
          active?: boolean
          attributes?: Json
          compare_at_price_cents?: number | null
          height_cm?: number | null
          id?: string
          length_cm?: number | null
          name: string
          price_cents: number
          product_id: string
          sku: string
          weight_grams?: number
          width_cm?: number | null
        }
        Update: {
          active?: boolean
          attributes?: Json
          compare_at_price_cents?: number | null
          height_cm?: number | null
          id?: string
          length_cm?: number | null
          name?: string
          price_cents?: number
          product_id?: string
          sku?: string
          weight_grams?: number
          width_cm?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "product_variants_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          active: boolean
          authenticity_verified: boolean
          best_seller: boolean
          brand_id: string | null
          category_id: string
          created_at: string
          description: string | null
          featured: boolean
          id: string
          manufacturer_id: string | null
          manufacturer_url: string | null
          name: string
          new_release: boolean
          nutrition_facts: Json
          seo_description: string | null
          seo_title: string | null
          short_description: string | null
          slug: string
          specifications: Json
          updated_at: string
        }
        Insert: {
          active?: boolean
          authenticity_verified?: boolean
          best_seller?: boolean
          brand_id?: string | null
          category_id: string
          created_at?: string
          description?: string | null
          featured?: boolean
          id?: string
          manufacturer_id?: string | null
          manufacturer_url?: string | null
          name: string
          new_release?: boolean
          nutrition_facts?: Json
          seo_description?: string | null
          seo_title?: string | null
          short_description?: string | null
          slug: string
          specifications?: Json
          updated_at?: string
        }
        Update: {
          active?: boolean
          authenticity_verified?: boolean
          best_seller?: boolean
          brand_id?: string | null
          category_id?: string
          created_at?: string
          description?: string | null
          featured?: boolean
          id?: string
          manufacturer_id?: string | null
          manufacturer_url?: string | null
          name?: string
          new_release?: boolean
          nutrition_facts?: Json
          seo_description?: string | null
          seo_title?: string | null
          short_description?: string | null
          slug?: string
          specifications?: Json
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "products_brand_id_fkey"
            columns: ["brand_id"]
            isOneToOne: false
            referencedRelation: "brands"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "products_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "products_manufacturer_id_fkey"
            columns: ["manufacturer_id"]
            isOneToOne: false
            referencedRelation: "manufacturers"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          full_name: string | null
          id: string
          phone: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          full_name?: string | null
          id: string
          phone?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          full_name?: string | null
          id?: string
          phone?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      promotions: {
        Row: {
          active: boolean
          created_at: string
          description: string | null
          discount_cents: number
          discount_percentage: number
          expires_at: string | null
          id: string
          minimum_order_cents: number
          name: string
          priority: number
          promotion_type: string
          rules: Json
          stackable: boolean
          starts_at: string | null
          updated_at: string
        }
        Insert: {
          active?: boolean
          created_at?: string
          description?: string | null
          discount_cents?: number
          discount_percentage?: number
          expires_at?: string | null
          id?: string
          minimum_order_cents?: number
          name: string
          priority?: number
          promotion_type: string
          rules?: Json
          stackable?: boolean
          starts_at?: string | null
          updated_at?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          description?: string | null
          discount_cents?: number
          discount_percentage?: number
          expires_at?: string | null
          id?: string
          minimum_order_cents?: number
          name?: string
          priority?: number
          promotion_type?: string
          rules?: Json
          stackable?: boolean
          starts_at?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      refunds: {
        Row: {
          amount_cents: number
          created_at: string
          id: string
          idempotency_key: string
          payment_id: string
          processed_at: string | null
          provider_refund_id: string | null
          reason: string | null
          requested_by: string | null
          status: string
          updated_at: string
        }
        Insert: {
          amount_cents: number
          created_at?: string
          id?: string
          idempotency_key: string
          payment_id: string
          processed_at?: string | null
          provider_refund_id?: string | null
          reason?: string | null
          requested_by?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          amount_cents?: number
          created_at?: string
          id?: string
          idempotency_key?: string
          payment_id?: string
          processed_at?: string | null
          provider_refund_id?: string | null
          reason?: string | null
          requested_by?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "refunds_payment_id_fkey"
            columns: ["payment_id"]
            isOneToOne: false
            referencedRelation: "payments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "refunds_requested_by_fkey"
            columns: ["requested_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      reviews: {
        Row: {
          comment: string | null
          created_at: string
          customer_id: string
          display_name: string | null
          id: string
          order_item_id: string | null
          product_id: string
          rating: number
          status: string
          title: string | null
          updated_at: string
          verified_purchase: boolean
        }
        Insert: {
          comment?: string | null
          created_at?: string
          customer_id: string
          display_name?: string | null
          id?: string
          order_item_id?: string | null
          product_id: string
          rating: number
          status?: string
          title?: string | null
          updated_at?: string
          verified_purchase?: boolean
        }
        Update: {
          comment?: string | null
          created_at?: string
          customer_id?: string
          display_name?: string | null
          id?: string
          order_item_id?: string | null
          product_id?: string
          rating?: number
          status?: string
          title?: string | null
          updated_at?: string
          verified_purchase?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "reviews_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviews_order_item_id_fkey"
            columns: ["order_item_id"]
            isOneToOne: false
            referencedRelation: "order_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviews_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      shipments: {
        Row: {
          charged_shipping_cents: number
          created_at: string
          delivered_at: string | null
          estimated_delivery_at: string | null
          external_shipment_id: string | null
          id: string
          label_storage_path: string | null
          order_id: string
          provider: string
          service_name: string
          shipped_at: string | null
          shipping_cost_cents: number
          shipping_quote_id: string | null
          status: string
          tracking_code: string | null
          tracking_url: string | null
          updated_at: string
        }
        Insert: {
          charged_shipping_cents?: number
          created_at?: string
          delivered_at?: string | null
          estimated_delivery_at?: string | null
          external_shipment_id?: string | null
          id?: string
          label_storage_path?: string | null
          order_id: string
          provider: string
          service_name: string
          shipped_at?: string | null
          shipping_cost_cents?: number
          shipping_quote_id?: string | null
          status?: string
          tracking_code?: string | null
          tracking_url?: string | null
          updated_at?: string
        }
        Update: {
          charged_shipping_cents?: number
          created_at?: string
          delivered_at?: string | null
          estimated_delivery_at?: string | null
          external_shipment_id?: string | null
          id?: string
          label_storage_path?: string | null
          order_id?: string
          provider?: string
          service_name?: string
          shipped_at?: string | null
          shipping_cost_cents?: number
          shipping_quote_id?: string | null
          status?: string
          tracking_code?: string | null
          tracking_url?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "shipments_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shipments_shipping_quote_id_fkey"
            columns: ["shipping_quote_id"]
            isOneToOne: false
            referencedRelation: "shipping_quotes"
            referencedColumns: ["id"]
          },
        ]
      }
      shipping_quotes: {
        Row: {
          cart_fingerprint: string
          cart_id: string | null
          created_at: string
          destination_postal_code: string
          estimated_business_days: number
          expires_at: string
          external_quote_id: string | null
          id: string
          origin_postal_code: string
          package_dimensions: Json
          price_cents: number
          provider: string
          service_code: string | null
          service_name: string
          status: string
          user_id: string | null
          weight_grams: number
        }
        Insert: {
          cart_fingerprint: string
          cart_id?: string | null
          created_at?: string
          destination_postal_code: string
          estimated_business_days: number
          expires_at: string
          external_quote_id?: string | null
          id?: string
          origin_postal_code: string
          package_dimensions?: Json
          price_cents: number
          provider: string
          service_code?: string | null
          service_name: string
          status?: string
          user_id?: string | null
          weight_grams: number
        }
        Update: {
          cart_fingerprint?: string
          cart_id?: string | null
          created_at?: string
          destination_postal_code?: string
          estimated_business_days?: number
          expires_at?: string
          external_quote_id?: string | null
          id?: string
          origin_postal_code?: string
          package_dimensions?: Json
          price_cents?: number
          provider?: string
          service_code?: string | null
          service_name?: string
          status?: string
          user_id?: string | null
          weight_grams?: number
        }
        Relationships: [
          {
            foreignKeyName: "shipping_quotes_cart_id_fkey"
            columns: ["cart_id"]
            isOneToOne: false
            referencedRelation: "carts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shipping_quotes_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      stock_reservations: {
        Row: {
          created_at: string
          expires_at: string
          id: string
          order_id: string
          quantity: number
          status: string
          variant_id: string
        }
        Insert: {
          created_at?: string
          expires_at: string
          id?: string
          order_id: string
          quantity: number
          status?: string
          variant_id: string
        }
        Update: {
          created_at?: string
          expires_at?: string
          id?: string
          order_id?: string
          quantity?: number
          status?: string
          variant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "stock_reservations_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_reservations_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      store_settings: {
        Row: {
          description: string | null
          is_public: boolean
          key: string
          updated_at: string
          value: Json
        }
        Insert: {
          description?: string | null
          is_public?: boolean
          key: string
          updated_at?: string
          value: Json
        }
        Update: {
          description?: string | null
          is_public?: boolean
          key?: string
          updated_at?: string
          value?: Json
        }
        Relationships: []
      }
      tracking_events: {
        Row: {
          created_at: string
          description: string
          external_event_id: string | null
          id: string
          location: string | null
          occurred_at: string
          shipment_id: string
          status: string
        }
        Insert: {
          created_at?: string
          description: string
          external_event_id?: string | null
          id?: string
          location?: string | null
          occurred_at: string
          shipment_id: string
          status: string
        }
        Update: {
          created_at?: string
          description?: string
          external_event_id?: string | null
          id?: string
          location?: string | null
          occurred_at?: string
          shipment_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "tracking_events_shipment_id_fkey"
            columns: ["shipment_id"]
            isOneToOne: false
            referencedRelation: "shipments"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          role: string
          user_id: string
        }
        Insert: {
          role: string
          user_id: string
        }
        Update: {
          role?: string
          user_id?: string
        }
        Relationships: []
      }
      webhook_events: {
        Row: {
          attempts: number
          created_at: string
          error_message: string | null
          event_type: string
          external_event_id: string
          id: string
          next_retry_at: string | null
          payload: Json
          processed_at: string | null
          provider: string
          status: string
        }
        Insert: {
          attempts?: number
          created_at?: string
          error_message?: string | null
          event_type: string
          external_event_id: string
          id?: string
          next_retry_at?: string | null
          payload?: Json
          processed_at?: string | null
          provider: string
          status?: string
        }
        Update: {
          attempts?: number
          created_at?: string
          error_message?: string | null
          event_type?: string
          external_event_id?: string
          id?: string
          next_retry_at?: string | null
          payload?: Json
          processed_at?: string | null
          provider?: string
          status?: string
        }
        Relationships: []
      }
      whatsapp_channels: {
        Row: {
          active: boolean
          created_at: string
          id: string
          label: string
          phone_number: string
          position: number
          updated_at: string
        }
        Insert: {
          active?: boolean
          created_at?: string
          id?: string
          label: string
          phone_number: string
          position?: number
          updated_at?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          id?: string
          label?: string
          phone_number?: string
          position?: number
          updated_at?: string
        }
        Relationships: []
      }
      whatsapp_order_items: {
        Row: {
          id: string
          position: number
          product_id: string
          product_name: string
          quantity: number
          sku: string
          stock_variant_id: string
          total_cents: number
          unit_price_cents: number
          variant_id: string | null
          variant_name: string | null
          whatsapp_order_id: string
        }
        Insert: {
          id?: string
          position: number
          product_id: string
          product_name: string
          quantity: number
          sku: string
          stock_variant_id: string
          total_cents: number
          unit_price_cents: number
          variant_id?: string | null
          variant_name?: string | null
          whatsapp_order_id: string
        }
        Update: {
          id?: string
          position?: number
          product_id?: string
          product_name?: string
          quantity?: number
          sku?: string
          stock_variant_id?: string
          total_cents?: number
          unit_price_cents?: number
          variant_id?: string | null
          variant_name?: string | null
          whatsapp_order_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_order_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_order_items_stock_variant_id_fkey"
            columns: ["stock_variant_id"]
            isOneToOne: false
            referencedRelation: "product_variants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_order_items_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_variants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_order_items_whatsapp_order_id_fkey"
            columns: ["whatsapp_order_id"]
            isOneToOne: false
            referencedRelation: "whatsapp_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_orders: {
        Row: {
          channel_id: string
          contact_id: string | null
          converted_at: string | null
          coupon_code: string | null
          coupon_id: string | null
          created_at: string
          customer_cpf: string | null
          customer_email: string | null
          customer_id: string | null
          customer_name: string | null
          customer_phone: string | null
          discount_cents: number
          estimated_total_cents: number
          id: string
          idempotency_key: string
          order_number: number
          status: string
          subtotal_cents: number
          updated_at: string
        }
        Insert: {
          channel_id: string
          contact_id?: string | null
          converted_at?: string | null
          coupon_code?: string | null
          coupon_id?: string | null
          created_at?: string
          customer_cpf: string | null
          customer_email?: string | null
          customer_id?: string | null
          customer_name?: string | null
          customer_phone?: string | null
          discount_cents?: number
          estimated_total_cents: number
          id?: string
          idempotency_key: string
          message_context?: Json | null
          order_number?: number
          status?: string
          subtotal_cents: number
          updated_at?: string
        }
        Update: {
          channel_id?: string
          contact_id?: string | null
          converted_at?: string | null
          coupon_code?: string | null
          coupon_id?: string | null
          created_at?: string
          customer_cpf?: string | null
          customer_email?: string | null
          customer_id?: string | null
          customer_name?: string | null
          customer_phone?: string | null
          discount_cents?: number
          estimated_total_cents?: number
          id?: string
          idempotency_key?: string
          message_context?: Json | null
          order_number?: number
          status?: string
          subtotal_cents?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_orders_channel_id_fkey"
            columns: ["channel_id"]
            isOneToOne: false
            referencedRelation: "whatsapp_channels"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_orders_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "customer_contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_orders_coupon_id_fkey"
            columns: ["coupon_id"]
            isOneToOne: false
            referencedRelation: "coupons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_orders_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      partner_wallet_balances: {
        Row: {
          balance_cents: number | null
          currency: string | null
          partner_id: string | null
          wallet_id: string | null
          wallet_type: string | null
        }
        Relationships: [
          {
            foreignKeyName: "partner_wallets_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      quote_whatsapp_cart: {
        Args: { p_items: Json; p_coupon_code?: string | null }
        Returns: Json
      }
      create_whatsapp_order: {
        Args: {
          p_channel_id: string
          p_coupon_code?: string | null
          p_customer: Json
          p_idempotency_key: string
          p_items: Json
        }
        Returns: Json
      }
      expire_stale_whatsapp_orders: { Args: never; Returns: number }
      list_customer_accounts: {
        Args: never
        Returns: {
          created_at: string
          email: string
          full_name: string
          id: string
          partner_id: string
          phone: string
          roles: string[]
          user_metadata: Json
        }[]
      }
      update_whatsapp_order_status: {
        Args: { p_order_id: string; p_status: string }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {},
  },
} as const
