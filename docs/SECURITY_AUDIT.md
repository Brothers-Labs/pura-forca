# Auditoria de segurança

Realizada em 26/11/2026 na branch `chore/quality-gate-audit`. Controles de projeto em
[SECURITY.md](SECURITY.md); schema em [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md).

## Método

1. Varredura de segredos nos arquivos versionados e em **todo o histórico Git** (`git grep` sobre
   `git rev-list --all`) por chaves `sb_secret_`, JWTs, `service_role`, chaves Asaas e arquivos `.env`.
2. Leitura do baseline do banco (políticas, grants, funções e triggers).
3. Sondagem real do banco remoto com a chave publicável, como visitante anônimo, em 49 tabelas.
   Foram feitas duas tentativas de escrita (inserir pedido e alterar produto); as duas foram negadas.
4. Testes automatizados de manipulação de preço, cupom, parcelamento, estoque e saque.

## Resultados

### Segredos

| Verificação | Resultado |
| --- | --- |
| Arquivos `.env` versionados | Somente `.env.example`, sem valores sensíveis |
| Segredos no histórico Git | Nenhum; as únicas ocorrências são as guardas de `env.ts` e a documentação |
| Chave no bundle | Só a chave publicável; `env.ts` recusa `sb_secret_`/`service_role` (coberto por teste) |
| Mock em produção | `env.ts` recusa `EXPO_PUBLIC_DATA_SOURCE=mock` com `EXPO_PUBLIC_APP_ENV=production` (coberto por teste) |

### Banco remoto, acesso anônimo

| Grupo | Tabelas | Resultado |
| --- | --- | --- |
| Vitrine pública | `products`, `product_variants`, `product_images`, `categories`, `brands`, `manufacturers`, `home_sections`, `banners`, `store_settings`, `institutional_pages` | Leitura permitida, como esperado |
| Clientes | `profiles`, `user_roles`, `addresses`, `favorites`, `carts`, `cart_items` | Negado |
| Pedidos e pagamentos | `orders`, `order_items`, `order_addresses`, `order_status_history`, `payments`, `payment_events`, `refunds`, `webhook_events`, `shipments`, `shipping_quotes`, `tracking_events` | Negado |
| Financeiro de parceiros | `partners`, `partner_members`, `partner_wallets`, `partner_wallet_balances`, `partner_transactions`, `partner_commissions`, `partner_withdrawals`, `partner_benefit_configs`, `partner_benefit_requests` | Negado |
| Comercial interno | `product_costs`, `coupons`, `coupon_usages`, `coupon_products`, `promotions`, `inventory_batches`, `inventory_movements`, `stock_reservations`, `audit_logs` | Negado |
| Escrita anônima | `INSERT` em `orders`, `UPDATE` em `products` | Negado (`42501`) |

### Isolamento entre usuários e parceiros (por leitura das políticas)

- Dados do cliente filtrados por `auth.uid()` (`profiles`, `addresses`, `orders`, `carts`, `favorites`).
- Dados de parceiro filtrados por `private.is_partner_member(partner_id)`; administradores via
  `private.is_admin()`.
- Grants por coluna limitam o que o usuário autenticado altera: `profiles` só `full_name` e `phone`.
  Também há grants por coluna em `reviews`, `payments`, `shipments` e `partner_withdrawals`.
- O ledger (`partner_transactions`) é imutável por trigger, e o saldo vem da view
  `partner_wallet_balances` com `security_invoker`, o que respeita o RLS de quem consulta.

O isolamento entre dois usuários autenticados e entre dois parceiros **não foi testado ao vivo**,
porque o banco não tem contas de teste. Isso fica para a homologação, com contas criadas para esse fim.

### Financeiro (frontend)

| Tentativa | Resultado | Teste |
| --- | --- | --- |
| Enviar preço, subtotal ou desconto no checkout | Ignorado; o total é recalculado pelo catálogo | `tests/integration/mock-commerce.test.ts` |
| Quantidade acima do estoque | `INSUFFICIENT_STOCK` | idem |
| Cupom inexistente | `COUPON_INVALID` | idem |
| Parcelamento acima do permitido | `VALIDATION_FAILED` | idem |
| Saque acima do saldo | `VALIDATION_FAILED` | idem |
| Envio duplicado do checkout | Mesmo pedido (idempotência) | idem |

O contrato `CheckoutRequest` só aceita IDs, quantidades, código de cupom, forma de pagamento e
chave de idempotência. O cartão trafega apenas como token, com os quatro últimos dígitos.

**Limite:** esses testes validam o Mock Mode e o contrato. No modo Supabase, o checkout ainda não
existe no servidor (Edge Functions pendentes), então a segurança financeira real ainda não está
implementada.

## Achados

| ID | Severidade | Achado | Situação |
| --- | --- | --- | --- |
| SEC-01 | P0 | Visitante sem `SELECT` em `inventory` derruba a listagem de produtos | Corrigido: migration aplicada em 16/12/2026 |
| SEC-02 | P1 | Newsletter sem permissão de inserção para visitantes | Corrigido na mesma migration |
| SEC-03 | P1 | `reviews` com `select('*')` era negado por grant de coluna | Corrigido no código |
| SEC-04 | P1 | Banco não aceita pedido de visitante (`orders.customer_id NOT NULL`) | Decisão de produto pendente |
| SEC-05 | P2 | Política de leitura dos buckets públicos permite listar arquivos | Restringir a leitura por caminho |
| SEC-06 | P2 | Sem Content-Security-Policy no deploy | Definir após fixar os domínios de Supabase, Asaas e CDN |
| SEC-07 | P2 | Isolamento entre usuários autenticados não testado ao vivo | Testar na homologação com contas de teste |
| SEC-08 | P3 | Cabeçalhos de segurança ausentes no host | `vercel.json` adicionado (HSTS, nosniff, frame, referrer, permissions) |
