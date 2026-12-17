# Contratos REST

Base: `EXPO_PUBLIC_API_URL` (ex.: `https://api.puraforca.com.br/api/v1`). Especificação formal em
[openapi.yaml](openapi.yaml). Os repositórios HTTP (`src/infrastructure/repositories/http`) já consomem
estes endpoints e validam as respostas com os mesmos schemas Zod do domínio.

## Convenções

- JSON UTF-8; datas ISO 8601; dinheiro em **centavos inteiros**.
- Item único: `{ "data": T }`. Listas paginadas:

```json
{ "data": [], "pagination": { "page": 1, "pageSize": 20, "totalItems": 100, "totalPages": 5 } }
```

- Erro padrão (mapeado para `AppError` pelo cliente):

```json
{ "error": { "code": "PRODUCT_NOT_FOUND", "message": "Produto não encontrado.", "details": null, "requestId": "req_001" } }
```

- Códigos conhecidos: ver `appErrorCodes` em `src/core/errors/app-error.ts`.
- Autenticação: cookie HttpOnly (web) ou `Authorization: Bearer` (nativo).
- Operações financeiras aceitam `Idempotency-Key`.

## Endpoints

| Domínio | Método e caminho | Repositório |
| --- | --- | --- |
| Loja | `GET /store/settings`, `GET /store/navigation`, `GET /store/faq`, `GET /store/pages` (slugs publicados), `GET /store/pages/:slug`, `GET /store/whatsapp-channels` (somente ativos), `POST /newsletter/subscriptions` | `HttpStoreRepository` |
| Home | `GET /home` (seções, banners, benefícios, marcas e vitrines em uma chamada) | `HttpHomeRepository` |
| Catálogo | `GET /categories`, `GET /brands`, `GET /manufacturers` | `HttpCatalogRepository` |
| Produtos | `GET /products`, `GET /search`, `GET /products/:slug`, `GET /products/:id/related`, `GET /products/:id/reviews` | `HttpProductRepository` |
| Carrinho | `POST /cart/coupon` (validação autoritativa; corpo com `channel`: `site` ou `whatsapp`) · `GET/POST/PATCH/DELETE /cart…`, `POST /cart/merge` (sincronização planejada) | `HttpCouponRepository` |
| Frete | `POST /shipping/quote`, `GET /shipping/tracking/:orderId`, `GET /addresses/lookup/:cep` | `BackendShippingProvider`, `HttpAddressLookupAdapter` |
| Checkout | `POST /checkout/confirm` (cria pedido e pagamento) · `validate`, `session` planejados | `HttpCheckoutRepository` |
| Pagamentos | `GET /payment-methods`, `POST /payments`, `GET /payments/:id` | `BackendPaymentProvider` |
| Auth | `POST /auth/login`, `/auth/register`, `/auth/logout`, `/auth/refresh`, `/auth/forgot-password`, `/auth/reset-password` | `HttpAuthRepository` |
| Cliente | `GET/PATCH /customers/me`, `GET/POST /customers/me/addresses`, `PATCH/DELETE /customers/me/addresses/:id`, `GET /customers/me/orders`, `GET /customers/me/whatsapp-orders`, `GET /customers/me/favorites`, `POST /customers/me/password` | `HttpCustomerRepository`, `HttpOrderRepository`, `HttpWhatsAppOrderRepository` |
| Pedidos | `GET /orders/:id`, `POST /orders/tracking`, `POST /orders/:id/reorder` | `HttpOrderRepository` |
| Parceiros | `GET /partners/me`, `/dashboard`, `/coupons`, `/commissions`, `/wallet`, `/transactions`, `/benefit-requests`; `POST /withdrawals`, `/credit-conversions`, `/benefit-requests`; `POST /partners/applications` | `HttpPartnerRepository` |
| Admin | `GET/PUT/DELETE /admin/{products,categories,brands,manufacturers,banners,benefits,home-sections,coupons,promotions,partners,whatsapp-channels}[/:id]`, `GET /admin/dashboard`, `GET /admin/orders`, `PATCH /admin/orders/:id/status`, `GET /admin/customers`, `GET /admin/customer-contacts`, `GET /admin/commissions`, `PATCH /admin/commissions/:id/status`, `GET /admin/whatsapp-orders`, `PATCH /admin/whatsapp-orders/:id/status`, `GET/PUT /admin/settings` | `HttpAdminRepository` |

### `GET /products` — parâmetros

`q`, `category`, `subcategory`, `brand[]`, `manufacturer[]`, `minPrice`, `maxPrice` (centavos),
`availability=in_stock`, `onSale`, `flavor[]`, `netWeight[]`, `format[]`, `flag`, `ids[]`,
`sort` (`relevance|price_asc|price_desc|best_sellers|newest|name_asc`), `page`, `pageSize` (≤ 60).
A resposta inclui `facets` calculadas sem o próprio filtro (ver `queryProducts`, implementação de referência).

### `POST /checkout/confirm`

Recebe apenas identificadores (`items[].productId/variantId/quantity`, `shippingOptionId`,
`couponCode`, dados do cliente e endereço, método de pagamento, token do cartão) e `idempotencyKey`.
O servidor reprecifica, revalida cupom/estoque/frete, reserva estoque, cria o pedido e a cobrança de
forma atômica e responde com o `Order`. Chaves repetidas retornam o mesmo pedido.

### `POST /whatsapp-orders`

Recebe `customer` (nome, e-mail, telefone e CPF opcional: `cpf` nulo ou vazio é aceito, um CPF informado é validado), `channelId`, `items[].productId/variantId/quantity`,
`couponCode` e `idempotencyKey` (também no cabeçalho). O servidor exige a compra pelo WhatsApp
habilitada e o número ativo, reprecifica os itens, valida o cupom com `channel: whatsapp` (inválido
responde `COUPON_INVALID`), numera o pedido (`WA-<n>`) com situação `awaiting_contact` e responde
com o `WhatsAppOrder`. Não reserva estoque nem cria cobrança. Chaves repetidas retornam o mesmo
pedido.

Cada pedido registra ou atualiza o contato de quem comprou (`CustomerContact`), com o CPF como
chave; sem CPF, o pedido entra no contato com o mesmo e-mail (cujo CPF não contradiga o do pedido),
e um CPF informado depois completa esse contato. Nome, e-mail e telefone passam a ser os do último pedido, `whatsAppOrdersCount` soma um e
`lastWhatsAppOrderAt` recebe a data do pedido. O pedido feito com login liga o contato à conta
(`customerId`); um pedido posterior como visitante não desfaz a ligação. A repetição de uma chave
de idempotência não conta de novo.

`GET /customers/me/whatsapp-orders` devolve os pedidos WhatsApp feitos com login pela conta, do
mais novo para o mais antigo. Pedidos feitos como visitante não aparecem, nem com o mesmo e-mail ou
CPF, porque nenhum dos dois prova quem os digitou.

### Ciclo de vida do pedido WhatsApp

O admin muda a situação por `PATCH /admin/whatsapp-orders/:id/status` com `{ status }`. Transições
permitidas (implementação de referência: `whatsapp-order-lifecycle.ts`):

| De | Para |
| --- | --- |
| `awaiting_contact` | `in_negotiation`, `converted`, `lost` |
| `in_negotiation` | `converted`, `lost` |
| `lost`, `expired` | `in_negotiation` |
| `converted` | nenhuma (final) |

Transição fora da tabela responde `409 CONFLICT`. Converter baixa o estoque dos itens uma única vez,
de forma atômica; sem estoque responde `INSUFFICIENT_STOCK` e nada muda. Pedidos em aberto sem
atualização há 7 dias passam a `expired`; `GET /admin/whatsapp-orders` aplica a expiração antes de
listar. `GET /admin/dashboard` inclui `whatsApp` com `ordersCount`, `openCount`, `convertedCount`,
`conversionRatePercentage` (convertidos sobre encerrados, `null` sem encerrados),
`convertedRevenueInCents` e `averageTicketInCents` (total estimado por pedido convertido, `null`
sem convertidos). O resumo traz ainda `awaitingPaymentCount`, `lowStockCount`,
`activeProductsCount`, `customersCount` (contas de cliente mais contatos do WhatsApp sem conta) e
`pendingCommissionsInCents`; `awaitingPaymentCount` e `pendingCommissionsInCents` são `null` quando o
backend não tem checkout online ou programa de parceiros.

### Clientes no admin

`GET /admin/customers` lista as contas (`Customer`) e `GET /admin/customer-contacts` os contatos do
WhatsApp (`CustomerContact`: `id`, `name`, `email`, `phone`, `cpf`, `customerId`,
`whatsAppOrdersCount`, `lastWhatsAppOrderAt`, `createdAt`). O app junta as duas listas em
`buildCustomerDirectory`: o contato entra na conta ligada a ele ou, se não tiver ligação, na conta
com o mesmo e-mail; os demais aparecem sozinhos, como clientes sem conta.

No modo Supabase, o registro, a listagem e a mudança de situação usam as funções
`create_whatsapp_order`, `expire_stale_whatsapp_orders` e `update_whatsapp_order_status`
(`supabase/migrations/20261216000000_whatsapp_orders.sql`); as regras de negócio chegam ao app como
SQLSTATE `P0001` com o código de erro do app na mensagem. O contato é registrado por um gatilho na
inclusão do pedido (`customer_contacts`), o cliente lê os próprios pedidos pela política
`owner_read` e o admin lista as contas pela função `list_customer_accounts`
(`supabase/migrations/20261217000000_customer_contacts.sql`).

### Cupons e configurações do WhatsApp

`Coupon.salesChannel` (`all` | `site` | `whatsapp`, padrão `all`) restringe o canal; fora dele a
validação responde `reason: sales_channel_not_allowed`. `StoreSettings.whatsAppOrder` tem
`enabled`, `greeting` (texto ou `null`) e `paymentMethods` (até 10 textos, na ordem da mensagem).
