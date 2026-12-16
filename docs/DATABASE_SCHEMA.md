# Schema do banco (Supabase)

Fonte: `supabase/migrations/20261126000000_remote_baseline.sql`, exportado do projeto remoto em
26/11/2026 com `supabase db dump` (somente leitura). O banco remoto é a referência; este documento
resume o que o baseline contém. Para regras de acesso, ver [SECURITY_AUDIT.md](SECURITY_AUDIT.md).

## Números

| Objeto | Quantidade | Observação |
| --- | --- | --- |
| Tabelas (`public`) | 49 | RLS habilitado em todas |
| Políticas RLS | 69 | 64 em `public` e 5 em `storage.objects` |
| Chaves estrangeiras | 77 | |
| Restrições `CHECK` | 113 | Valores monetários e quantidades não negativos, enums por `CHECK` |
| Índices | 54 | 4 únicos parciais |
| Triggers | 25 | 23 de `updated_at`, 1 de ledger imutável e 1 em `auth.users` |
| Funções (`private`) | 5 | Todas com `search_path = ''` |
| View | 1 | `partner_wallet_balances`, com `security_invoker = true` |
| Buckets de Storage | 5 | `products`, `banners`, `brands`, `categories` (públicos) e `private-documents` |

Valores monetários são inteiros em centavos (66 colunas `*_cents`), alinhados a
`src/shared/utils/money.ts`.

## Tabelas por domínio

| Domínio | Tabelas |
| --- | --- |
| Catálogo | `products`, `product_variants`, `product_images`, `product_costs`, `categories`, `brands`, `manufacturers`, `reviews`, `favorites` |
| Estoque | `inventory`, `inventory_batches`, `inventory_movements`, `stock_reservations` |
| Conteúdo | `store_settings`, `home_sections`, `banners`, `institutional_pages`, `newsletter_subscriptions`, `whatsapp_channels`¹ |
| Pedidos WhatsApp | `whatsapp_orders`², `whatsapp_order_items`² |
| Clientes | `profiles`, `user_roles`, `addresses` |
| Carrinho e promoções | `carts`, `cart_items`, `coupons`, `coupon_products`, `coupon_categories`, `coupon_brands`, `coupon_usages`, `promotions` |
| Pedidos | `orders`, `order_items`, `order_addresses`, `order_status_history` |
| Pagamentos | `payments`, `payment_events`, `refunds`, `webhook_events` |
| Logística | `shipments`, `shipping_quotes`, `tracking_events` |
| Parceiros | `partners`, `partner_members`, `partner_benefit_configs`, `partner_benefit_requests`, `partner_commissions`, `partner_wallets`, `partner_transactions`, `partner_withdrawals` |
| Auditoria | `audit_logs` |

¹ Proposta em `supabase/migrations/20261130000000_whatsapp_order_channels.sql`, ainda não aplicada;
os números acima descrevem o baseline.

² Proposta em `supabase/migrations/20261216000000_whatsapp_orders.sql`, ainda não aplicada, com a
coluna `coupons.sales_channel` (`all`, `site`, `whatsapp`). Leitura só para administradores (RLS);
escrita só pelas funções `create_whatsapp_order` (reprecifica e valida o cupom no banco),
`update_whatsapp_order_status` (transições e baixa de estoque na conversão, com
`inventory_movements`) e `expire_stale_whatsapp_orders`. Teste de integração em
`supabase/tests/whatsapp_orders.sql`, executado só em banco local descartável.

## Funções e triggers

| Objeto | Tipo | Função |
| --- | --- | --- |
| `private.is_admin()` | `SECURITY DEFINER` | Usada pelas políticas para identificar administradores |
| `private.is_partner_member(uuid)` | `SECURITY DEFINER` | Isola os dados de cada parceiro |
| `private.new_profile()` | `SECURITY DEFINER`, trigger `pura_forca_new_user` em `auth.users` | Cria o perfil e o papel `customer` no cadastro |
| `private.prevent_ledger_change()` | Trigger `partner_ledger_immutable` | Impede `UPDATE`/`DELETE` em `partner_transactions` |
| `private.touch_updated_at()` | Trigger `pura_forca_touch_updated_at` | Atualiza `updated_at` em 23 tabelas |

## Integridade financeira garantida pelo banco

- Unicidade de idempotência: `orders (customer_id, idempotency_key)`, `payments`, `refunds`,
  `partner_transactions` e `partner_withdrawals` (`idempotency_key` único).
- Eventos de gateway sem duplicidade: `payment_events (payment_id, provider_event_id)`,
  `payments (provider, provider_payment_id)` e `refunds (payment_id, provider_refund_id)`.
- Estoque: `inventory.on_hand >= 0` e `0 <= reserved <= on_hand`, o que impede vender acima do
  disponível mesmo com concorrência.
- Comissões: `partner_commissions (partner_id, order_id, commission_type)` único.
- Cupons: `coupon_usages (coupon_id, order_id)` único.
- Ledger de parceiros imutável por trigger.

## Pontos de atenção

| Ponto | Impacto | Encaminhamento |
| --- | --- | --- |
| `orders.customer_id` é `NOT NULL` | O banco não aceita pedido de visitante; o checkout atual permite comprar sem login | Decidir antes das Edge Functions: exigir login ou criar cliente convidado no servidor |
| `profiles` não tem coluna de CPF | CPF não é salvo no modo Supabase | Migration aditiva com coluna protegida por grant de coluna |
| Visitante sem `SELECT` em `inventory` | A listagem de produtos falha para visitantes | Migration `20261126010000_storefront_public_access.sql` (aguardando autorização) |
| Histórico de migrations remoto vazio | `db push` tentaria recriar o schema | `supabase migration repair --status applied 20261126000000` antes de qualquer push |

## Como reproduzir o ambiente

O baseline inclui os schemas `public` e `private`, o trigger em `auth.users`, os buckets
(`INSERT ... ON CONFLICT DO NOTHING`) e as políticas de `storage.objects`. Em um projeto novo,
`supabase db push` recria tudo. **No projeto remoto atual, nunca aplicar o baseline**: marcar como
aplicado com `migration repair`. Passo a passo em [SUPABASE_INTEGRATION.md](SUPABASE_INTEGRATION.md).
