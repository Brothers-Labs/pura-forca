# Integração com Supabase

Projeto remoto: `pura-forca-backend` (`jrrcflsfzyvqkaemujuj`), marcado pelo CLI como **produção**.
A auditoria inicial foi feita em modo somente leitura (`db dump`, consultas com a chave
publicável), sem aplicar migrations, seeds ou alterações de dados. A publicação posterior está
registrada abaixo.

## Estado da publicação em 18/12/2026

Aplicadas no projeto `pura-forca-backend`, após revisão, testes de PostgreSQL no CI e dry-run:

- `20261218010000_optional_whatsapp_identification.sql`: identificação opcional nos pedidos.
- `20261218020000_server_whatsapp_message_context.sql`: contexto da mensagem registrado pelo banco.
- `20261218030000_whatsapp_cart_quote.sql`: cotação somente de leitura para itens, estoque e cupons.
- `20261218040000_whatsapp_order_aggregate_stock.sql`: estoque agregado e revalidação do destino nos reenvios.

A aplicação usou o projeto remoto explícito e `--skip-vault`, sem seeds ou alterações de roles.
O histórico remoto confirmou todas as versões. Antes da aplicação, foi salvo um backup privado
das funções, constraints, colunas e tabelas de pedidos, itens e contatos em
`%LOCALAPPDATA%/PuraForca/backups/20261218-173741-pedidos/`.

A API pública de produção foi verificada com uma cotação de variante ativa: preços coincidiram
com o catálogo do servidor e um cupom inexistente retornou rejeição explícita. Essa verificação
não criou pedidos nem enviou mensagens. O frontend e a publicação automática seguem o processo
descrito em [PUBLICACAO_PRODUCAO.md](PUBLICACAO_PRODUCAO.md); fazer merge exige acompanhar também
o job de publicação e a configuração dos secrets do GitHub.

## Dados cadastrados em produção

- 18/12/2026, com autorização explícita: cupom `WHATSAPP-AMIGOS` (10%, canal `whatsapp`, ativo,
  sem limite de uso nem pedido mínimo), inserido com `supabase db query --remote`. A cotação
  pública confirmou o desconto (R$ 320,00 → R$ 288,00) sem criar pedidos. Novos cupons ainda são
  cadastrados por SQL: o painel admin não grava cupons no modo Supabase.

## Ativação

```env
EXPO_PUBLIC_DATA_SOURCE=supabase
EXPO_PUBLIC_SUPABASE_URL=https://jrrcflsfzyvqkaemujuj.supabase.co
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
```

`src/core/config/env.ts` recusa a inicialização se a chave estiver ausente, ainda for um
placeholder ou for uma chave secreta (`sb_secret_...`/`service_role`).

## Domínios por fonte de dados

| Domínio                                               | Modo `supabase`                                                | Situação                                           |
| ----------------------------------------------------- | -------------------------------------------------------------- | -------------------------------------------------- |
| Catálogo (categorias, marcas, fabricantes)            | Supabase (`SupabaseCatalogRepository`)                         | Implementado; banco ainda sem dados                |
| Produtos, busca, relacionados, avaliações             | Supabase (`SupabaseProductRepository`)                         | Bloqueado pela migration de estoque                |
| Home e configurações da loja                          | Supabase (`SupabaseHomeRepository`, `SupabaseStoreRepository`) | Implementado; requer seed estrutural               |
| Auth (login, cadastro, recuperação e troca de senha)  | Supabase Auth (`SupabaseAuthRepository`)                       | Implementado, aguardando homologação               |
| Conta do cliente (perfil, endereços)                  | Supabase (`SupabaseCustomerRepository`)                        | Implementado, aguardando homologação; CPF pendente |
| Pedidos, carrinho, cupons, checkout, parceiros, admin | REST (`EXPO_PUBLIC_API_URL`)                                   | Próximas etapas                                    |

Os domínios ainda não migrados usam explicitamente o contrato REST. Não existe fallback para dados
mockados fora do Mock Mode.

## Versionamento do banco

- `supabase/migrations/20261126000000_remote_baseline.sql`: dump dos schemas `public` e `private`,
  acrescido do trigger `pura_forca_new_user` (schema `auth`), dos 5 buckets e das políticas de
  Storage. Gerado com `supabase db dump` porque `db pull` grava na tabela de histórico remota.
- O histórico remoto de migrations está **vazio**. Antes do primeiro `db push`, marcar o baseline
  como aplicado (escrita no remoto, exige autorização):

  ```bash
  npx supabase migration repair --status applied 20261126000000
  npx supabase db push --dry-run   # revisar
  npx supabase db push             # somente com autorização
  ```

- `supabase/migrations/20261126010000_storefront_public_access.sql`: **proposta**, ver abaixo.
- `supabase/seeds/store_settings_structure.sql`: **proposta** de seed de navegação e benefícios.
- `supabase/migrations/20261130000000_whatsapp_order_channels.sql` e
  `supabase/seeds/whatsapp_order.sql`: **proposta** da compra pelo WhatsApp (ver abaixo).
- `supabase/migrations/20261216000000_whatsapp_orders.sql`: **proposta** dos pedidos WhatsApp e do
  canal dos cupons; validada num Postgres local (`public.ecr.aws/supabase/postgres:17.12.0.000`)
  com `supabase/tests/whatsapp_orders.sql`.

## Auditoria do schema

| Item            | Resultado                                                                                                            |
| --------------- | -------------------------------------------------------------------------------------------------------------------- |
| Tabelas         | 49 em `public`, todas com RLS habilitado                                                                             |
| View financeira | `partner_wallet_balances` com `security_invoker = true` (respeita a RLS das carteiras)                               |
| Funções         | 5 em `private`, `SECURITY DEFINER` com `search_path = ''` e `EXECUTE` revogado de `PUBLIC`                           |
| Triggers        | 24; ledger de parceiros imutável (`prevent_ledger_change`); perfil e papel criados no cadastro                       |
| Grants          | Por tabela e por coluna (ex.: `reviews` oculta `customer_id`; `profiles` só permite atualizar `full_name` e `phone`) |
| Storage         | 4 buckets públicos de mídia e `private-documents` privado; escrita somente para administradores                      |
| RPCs públicas   | Nenhuma                                                                                                              |

## Revisão de RLS

Validado com a chave publicável (visitante):

| Consulta                        | Resultado                                           |
| ------------------------------- | --------------------------------------------------- |
| Categorias, marcas, fabricantes | Permitido (0 registros ativos)                      |
| Banners, seções da Home         | Permitido (7 seções)                                |
| Configurações públicas          | Permitido (10 chaves)                               |
| Produtos com estoque embutido   | **Negado**: `permission denied for table inventory` |
| `reviews` com `select *`        | Negado por grant de coluna (corrigido no código)    |
| Pedidos                         | Negado (esperado)                                   |

Achados:

1. **P0 (modo supabase)**: visitantes não leem `inventory` (sem grant e com política só de
   administrador). A listagem de produtos inteira falha. Correção proposta: grant `SELECT` para
   `anon` e política restrita a variantes ativas de produtos ativos.
2. **P1**: `newsletter_subscriptions` não tem grant nem política de inserção; o formulário de
   newsletter falha. Correção proposta: grant de inserção por coluna (`email`, `source`,
   `consent_version`, `consent_at`) e política com validação de e-mail. Status e confirmação
   continuam controlados pelo backend (double opt-in).
3. **P1 (corrigido)**: o repositório de avaliações usava `select('*')`, rejeitado pelo grant por
   coluna. Agora seleciona apenas as colunas públicas.
4. **P3**: a política `pura_forca_public_media_read` permite listar objetos dos buckets públicos.
   URLs públicas funcionam sem ela; avaliar remoção para evitar enumeração de arquivos.
5. Carrinho, pedidos, pagamentos e cupons só têm políticas de leitura: toda escrita deverá passar
   por Edge Functions com validação de preço, estoque e cupom no servidor (esperado).

## Contrato de `store_settings`

Chaves públicas (`is_public = true`), em snake_case como já existem no banco:

| Chave                                                                                 | Obrigatória | Padrão quando ausente                                  |
| ------------------------------------------------------------------------------------- | ----------- | ------------------------------------------------------ |
| `store_name`, `slogan`, `domain`                                                      | Sim         | Erro de configuração                                   |
| `navigation`                                                                          | Sim         | Erro de configuração                                   |
| `legal`, `contact`                                                                    | Não         | Campos nulos (bloco oculto)                            |
| `social_links`, `top_bar_messages`, `payment_badges`, `faq`, `home_benefits`          | Não         | Lista vazia                                            |
| `maximum_installments`                                                                | Não         | `1`                                                    |
| `minimum_installment_cents`, `pix_discount_percentage`, `free_shipping_minimum_cents` | Não         | `0`                                                    |
| `free_shipping_enabled`, `newsletter_enabled`                                         | Não         | `false`                                                |
| `demo_notice`                                                                         | Não         | `null`                                                 |
| `whatsapp_order`                                                                      | Não         | `{ enabled: false }` e destaques nulos (painel oculto) |

Chave presente com valor inválido é sempre erro: nunca é substituída silenciosamente.

## Compra pelo WhatsApp

A identificação no formulário WhatsApp é inteiramente opcional: nome, e-mail, telefone e CPF.
Dados preenchidos continuam validados; a mensagem inclui somente os dados informados, omite
opções de pagamento e termina com "Aguarde, em breve você será atendido!".

**Ordem de publicação:** aplicar `20261218010000_optional_whatsapp_identification.sql` antes de
publicar esse frontend contra o Supabase. A migration torna nome/e-mail/telefone anuláveis nos
pedidos e contatos, preserva as validações para valores informados e as regras de preço, estoque
e idempotência. Sem CPF/e-mail/conta/telefone, o pedido fica sem contato; nome isolado não identifica
um cliente. Pedidos com apenas telefone não são agrupados por esse número. Atualizações parciais
preservam dados anteriores. A migration está versionada e deve seguir o fluxo de aplicação no
ambiente de destino; fazer push do código não aplica migrations no projeto remoto.

Os números de venda ficam na tabela `whatsapp_channels` (`label`, `phone_number` no formato do
wa.me — DDI + DDD + número, só dígitos, garantido por `CHECK` —, `active` e `position`). Visitantes
leem apenas os números ativos (`whatsapp_channels_public_read`); a escrita é exclusiva de
administradores (`admin_manage`). A chave `whatsapp_order` de `store_settings` liga o painel do
carrinho e guarda os destaques (desconto, entrega e condições especiais), sempre definidos pelo
admin. Com mais de um número ativo, o cliente escolhe com quem falar, na ordem de `position`.

Cada pedido registra ou atualiza o contato de quem comprou em `customer_contacts` (CPF único quando
informado; sem CPF, o contato com o mesmo e-mail, e um CPF posterior completa o contato; nome,
e-mail e telefone do último pedido; `customer_id` da conta que pediu com login; contagem e data do
último pedido), por um gatilho `BEFORE INSERT` em `whatsapp_orders` que também grava
`whatsapp_orders.contact_id`. Só administradores leem os contatos. O cliente lê os próprios pedidos
WhatsApp (`owner_read`: `customer_id = auth.uid()`) e os itens deles; o admin lista as contas, com o
e-mail de `auth.users`, pela função `list_customer_accounts()` (negada a visitantes e a quem não é
admin). Migrations: `20261217000000_customer_contacts.sql` e `20261218000000_optional_whatsapp_cpf.sql`
(CPF opcional no pedido WhatsApp, aplicada em produção em 16/12/2026).

Seções da Home (`home_sections.section_type`): `hero`, `benefits`, `banners`, `product_carousel`
(com `settings.filter` = `featured` | `new_release` | `best_seller` | `on_sale`), `brands` e
`partners_cta`. O tipo `newsletter` é ignorado na Home porque o formulário fica no rodapé.

## Supabase Auth

- Sessão: o cliente Supabase persiste a sessão no `keyValueStorage` e renova o token sozinho.
  `synchronizeSupabaseSession` espelha login, renovação e logout no store de autenticação do app,
  e restaura o perfil quando o app reabre com uma sessão Supabase válida.
- Perfil: o trigger `pura_forca_new_user` cria o perfil vazio e o papel `customer`. Nome e telefone
  do cadastro vão para `user_metadata` e são copiados para `profiles` no primeiro login (necessário
  quando a confirmação de e-mail está ativa, pois o cadastro não devolve sessão).
- Papéis: `admin` > `partner` (ou vínculo ativo em `partner_members`) > `customer`. `operator`
  ainda não tem área própria e é tratado como cliente.
- Preferências de comunicação ficam em `user_metadata` (não sensível). **CPF não é salvo**: a
  tabela `profiles` não tem coluna de documento e o JWT não deve carregar dados pessoais; o
  formulário recebe uma mensagem explícita até existir a coluna (com grant restrito) no banco.
- Logout encerra só o dispositivo atual (`scope: 'local'`).

Configuração necessária no painel (Authentication), escrita no projeto remoto e portanto pendente
de autorização:

1. **Site URL** e **Redirect URLs**: domínio de staging/produção, incluindo `/entrar` e
   `/redefinir-senha`.
2. Template **Reset Password**: o link deve levar o _token hash_ para a tela existente:

   ```html
   <a href="{{ .SiteURL }}/redefinir-senha?token={{ .TokenHash }}">Redefinir senha</a>
   ```

3. SMTP próprio (ex.: Resend) antes da produção; o SMTP padrão do Supabase tem limite baixo de envio.

## Aplicado em produção (16/12/2026)

Com autorização explícita, no projeto `pura-forca-backend`: `migration repair` do baseline, as
migrations `20261126010000`, `20261130000000` e `20261216000000`, e os seeds listados em
`supabase/config.jsonc` (`store_settings_structure`, `whatsapp_order` e `catalog`), com
`npx supabase db push --remote --include-seed`. O seed do catálogo é gerado por
`node scripts/generate-catalog-seed.mjs` a partir de `src/mocks/data`: ids determinísticos e
`ON CONFLICT DO NOTHING`, então rodar de novo não duplica nem sobrescreve preços e estoque.
Site URL e Redirect URLs do Auth foram aplicados com `supabase config push` a partir de um config
mínimo (só essas propriedades), para não levar ao remoto as configurações locais.

Em seguida, também com autorização, a migration `20261217000000_customer_contacts.sql`
(`npx supabase db push --remote`), depois de um novo backup. A verificação no banco real rodou numa
transação desfeita, com pedidos de número fixo para não consumir a sequência: gatilho dos contatos,
leitura só dos próprios pedidos e itens pelo cliente, contatos e `list_customer_accounts` só para
admin e nenhum acesso de visitante.

Em 17/12/2026, com autorização, as páginas institucionais (Sobre, Política de privacidade, Termos de
uso, Trocas e devoluções, Política de entrega): `supabase/seeds/institutional_pages.sql`, gerado por
`node scripts/generate-institutional-seed.mjs` a partir de
`src/mocks/data/institutional-pages.json`. O conteúdo vai em markdown (`## ` abre uma seção, linha
em branco separa parágrafos), que `toInstitutionalPage` lê de volta. Diferente do catálogo, o seed
atualiza as páginas existentes (`ON CONFLICT (slug) DO UPDATE`): o JSON do repositório é a fonte dos
textos. Página com `requiresLegalReview` vai sem `published_at` e não aparece na loja. Aplicado com
`supabase db query --remote -f` depois do backup da tabela (vazia) em
`backups/supabase-20261217-institutional/`; a leitura como visitante pela API pública retornou as
cinco páginas publicadas, com as seções.

## Pendências que dependem de autorização

- Estoque real: o catálogo entrou com o estoque fictício do Mock Mode.
- Template de recuperação de senha (`supabase/templates/recovery.html`): o plano Free só permite
  editar templates com SMTP próprio. Até lá a recuperação de senha pelo app não funciona.
- SMTP próprio (Resend) para os e-mails do Auth.
- Opcional: agendar `expire_stale_whatsapp_orders()` no `pg_cron` (o admin já expira ao listar).
