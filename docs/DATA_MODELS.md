# Modelos de dados

Todos os modelos são schemas Zod com tipos inferidos (`z.infer`). Convenções: IDs string estáveis,
datas ISO 8601 com fuso, valores monetários em **centavos inteiros**, enums tipados.

## Entidades e arquivos

| Entidade | Schema | Seed |
| --- | --- | --- |
| Product, ProductVariant, ProductImage, Inventory, ProductSpecification, ProductNutritionFacts | `features/products/models/product.schema.ts` | `products.json`, `product-variants.json` |
| Review | `features/products/models/review.schema.ts` | `reviews.json` |
| Promotion | `features/products/models/promotion.schema.ts` | `promotions.json` |
| Category, Brand, Manufacturer | `features/catalog/models/catalog.schema.ts` | `categories.json`, `brands.json`, `manufacturers.json` |
| Banner, Benefit, HomeSection | `features/home/models/home.schema.ts` | `banners.json`, `benefits.json`, `home-sections.json` |
| StoreSettings, Navigation, FaqItem, InstitutionalPage, NewsletterSubscription | `features/store/models/store-settings.schema.ts` | `store-settings.json`, `navigation.json`, `faq.json`, `institutional-pages.json` |
| Coupon, CouponValidation | `features/coupons/models/coupon.schema.ts` | `coupons.json` |
| ShippingOption, ShippingQuote, regras mock | `features/shipping/models/shipping.schema.ts` | `shipping-options.json` |
| PaymentMethod, Payment, PaymentStatus | `features/payments/models/payment.schema.ts` | `payment-methods.json` |
| Customer, Address | `features/customers/models/customer.schema.ts` | `customers.json`, `addresses.json` |
| Order, OrderItem, OrderStatus | `features/orders/models/order.schema.ts` | `orders.json` |
| Partner, PartnerCommission, PartnerTransaction, PartnerWallet, PartnerBenefitRequest | `features/partners/models/partner.schema.ts` | `partners.json`, `partner-commissions.json`, `partner-transactions.json` |
| Cart, CartItem, CartTotals | `features/cart/models/cart.types.ts` | (estado local) |
| CheckoutRequest | `features/checkout/models/checkout.schema.ts` | — |
| Favorite | `features/favorites/store/favorites.store.ts` | (estado local) |

## Como cadastrar produtos mockados

1. Adicione o registro em `src/mocks/data/products.json` seguindo `productRecordSchema`
   (marca, fabricante e categoria precisam existir nos respectivos JSONs).
2. Variações (sabor/tamanho) vão em `product-variants.json` com `productId`.
3. Rode `npm test`: os seeds são validados; um campo inválido falha com a mensagem do Zod.
4. Se o navegador já tem dados persistidos, use **Administração → Dashboard → Restaurar dados**.

## Relacionamentos

```
Manufacturer 1─N Brand 1─N Product N─1 Category (parentId → Category)
Product 1─N ProductVariant      Product 1─N ProductImage      Product 1─N Review
Customer 1─N Address            Customer 1─N Order             Order 1─N OrderItem
Order 1─1 Payment               Order N─1 Coupon (por código)  Order N─1 Partner (atribuição)
Partner 1─N Coupon              Partner 1─N PartnerCommission  Partner 1─N PartnerTransaction
Partner 1─N PartnerBenefitRequest   HomeSection N─M Product (via flag, promoção ou lista manual)
```

## Modelo relacional sugerido (PostgreSQL / Supabase)

| Tabela | Colunas principais | Observações |
| --- | --- | --- |
| `manufacturers` | id, name, website, country, partnership_verified, active | |
| `brands` | id, slug (unique), name, manufacturer_id FK, logo_url, featured, position, active | |
| `categories` | id, slug (unique), name, parent_id FK nullable, position, show_in_menu, active, seo_* | |
| `products` | id, sku (unique), slug (unique), name, descriptions, brand_id, manufacturer_id, category_id, subcategory_id, price_cents, compare_at_price_cents, weight_g, dims, specifications jsonb, nutrition_facts jsonb, label_content jsonb, authenticity jsonb, flags, sales_count, seo_*, timestamps | `CHECK (price_cents >= 0)` |
| `product_variants` | id, product_id FK, sku unique, name, flavor, size, price_cents nullable, active | |
| `inventory` | product_id/variant_id, available_quantity, reserved_quantity, status | Baixa transacional com `SELECT … FOR UPDATE` |
| `product_images` | id, product_id, storage_path, alt, position | Storage bucket |
| `customers` | id = auth.users.id, name, email, phone, cpf (criptografado), role, partner_id, preferences | RLS por `auth.uid()` |
| `addresses` | id, customer_id FK, label, recipient, postal_code, street, number, complement, neighborhood, city, state, is_default | Único default por cliente (índice parcial) |
| `coupons` | id, code unique, type, origin, percentage, fixed_cents, minimum_cents, maximum_cents, usage_limit, usage_count, per_customer_limit, first_purchase_only, partner_id, combinable, active, starts_at, expires_at | |
| `coupon_eligibility` | coupon_id, scope (category/product/manufacturer), target_id | |
| `orders` | id, number unique, customer_id nullable, customer snapshot, status, totals (cents), coupon_code, shipping snapshot jsonb, partner_id, idempotency_key unique, timestamps | |
| `order_items` | id, order_id, product_id, variant_id, sku, name, unit_price_cents, quantity, total_cents | Snapshot imutável |
| `order_status_history` | order_id, status, occurred_at, note, actor | Auditoria |
| `payments` | id, order_id, provider, provider_payment_id, method, status, amount_cents, installments, instructions jsonb, failure_reason | |
| `payment_events` | id, provider, event_id unique, payload jsonb, processed_at | Idempotência de webhooks |
| `partners`, `partner_commissions`, `partner_transactions`, `partner_benefit_requests` | conforme schemas | Saldo derivado do ledger |
| `banners`, `home_sections`, `benefits`, `store_settings`, `faq`, `institutional_pages` | conforme schemas | Conteúdo editável |
| `newsletter_subscriptions` | email unique, consent, subscribed_at | LGPD |
| `audit_logs` | actor_id, action, entity, entity_id, diff jsonb, created_at | RBAC/Auditoria |
