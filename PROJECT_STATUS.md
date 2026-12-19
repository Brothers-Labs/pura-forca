# Status do projeto — Pura Força

Atualizado em 18/12/2026. Branch de homologação: `staging`.

## Objetivo

E-commerce universal (web, Android e iOS) da Pura Força Suplementos, com Mock Mode, API Mode (REST)
e integração com Supabase.

## Stack

Expo SDK 58, Expo Router, React Native Web, TypeScript strict, TanStack Query, Zustand, React Hook
Form, Zod, Supabase JS, Jest, Playwright e GitHub Actions.

## Arquitetura

Screen → Hook → Service → Repository (interface) → Mock, HTTP ou Supabase. A fonte é escolhida por
`EXPO_PUBLIC_DATA_SOURCE` em `src/core/providers/dependencies.ts`. Detalhes em
[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) e [docs/SUPABASE_INTEGRATION.md](docs/SUPABASE_INTEGRATION.md).

## Fases

| Fase                                              | Situação                                           |
| ------------------------------------------------- | -------------------------------------------------- |
| Plataforma completa em Mock Mode                  | Concluída                                          |
| Baseline do banco e auditoria de RLS              | Concluída (somente leitura)                        |
| Vitrine no Supabase (catálogo, produto, Home)     | Em produção no Supabase (16/12/2026)               |
| Supabase Auth e conta do cliente                  | Implementada; aguardando homologação               |
| Quality gate e auditoria                          | Concluída                                          |
| Pedidos, carrinho, cupons e checkout transacional | Não iniciada (Edge Functions)                      |
| Portal de parceiros e admin no Supabase           | Não iniciada                                       |
| Asaas (sandbox), frete, Storage pelo painel       | Não iniciada                                       |
| Demonstração na Vercel                            | Integração Git ativa; aguarda merge em `main`      |
| SEO técnico (pré-renderização, sitemap, robots)   | Concluída (`feat/seo-foundation`); ver SEO.md      |
| Compra pelo WhatsApp (carrinho, admin, banco)     | Em produção no Supabase; testada ponta a ponta     |
| Clientes, dashboard e Meus pedidos no Supabase    | Em produção no Supabase (16/12/2026)               |
| Menu lateral das áreas logadas                    | Concluída (`feat/account-sidebar`)                 |

## Funcionalidades

- **Reais (Supabase)**: leitura de catálogo, Home e configurações; login, cadastro, recuperação e troca
  de senha; perfil e endereços; compra pelo WhatsApp; cadastro de clientes pelos pedidos, Clientes e
  Dashboard no admin e pedidos WhatsApp em "Meus pedidos".
- **Mockadas**: todo o fluxo em Mock Mode, incluindo carrinho, cupons, frete, checkout, pagamentos,
  pedidos, parceiros e admin.
- **Somente contrato REST**: pedidos, carrinho, cupons, checkout, pagamentos, parceiros e admin no
  modo `supabase`.

Detalhe por módulo e integração: [docs/BACKEND_IMPLEMENTATION_STATUS.md](docs/BACKEND_IMPLEMENTATION_STATUS.md).

## Catálogo

O Mock Mode usa o catálogo real da Essential Nutrition: 32 produtos (34 páginas da marca; as três gomas
de creatina viraram um produto com variações de sabor), 8 categorias e 96 fotos em WebP. Nome,
descrição, tabela nutricional, ingredientes, modo de uso, advertências e fotos vêm das páginas
oficiais da marca, consultadas em 30/11/2026.

Em 01/12/2026 entraram as marcas **Nutra Gold** (Whey DUO Protein 900g em 5 sabores e Creatina
Monohidratada 300g) e **True** (True Whey Protein Dark Chocolate e Coconut Ice Cream 837g e True
Protein Vanilla Ice Cream 900g): 9 produtos, 10 fotos e o mesmo nível de detalhe, vindos das páginas
oficiais de cada marca. Total: 41 produtos de 3 marcas. A Creatina Nutra Gold não tem tabela
nutricional publicada pela marca, então a página do produto não mostra a tabela.

Pendente de validação pela Pura Força:

- **Preços**: preço cheio publicado pela marca, sem os descontos de campanha dela.
- **Estoque**: fictício (30 unidades; 20 nos produtos Nutra Gold e True; Red Berry Whey e o sabor Laranja das gomas esgotados para testes).
- **Peso e medidas para frete**: estimados pelo tipo e conteúdo da embalagem.
- **Autorização** de uso das fotos e textos das marcas (Essential Nutrition, Nutra Gold e True). A procedência continua como não verificada
  (`authenticity.verified: false`) e não se afirma parceria.
- **Avaliações**: as dos clientes da marca não foram copiadas.

## Bloqueios (dependem de autorização ou decisão)

Com autorização, em 16/12/2026: migration `20261218000000_optional_whatsapp_cpf.sql` (CPF opcional
no pedido WhatsApp, contato por e-mail quando não há CPF). O `pg_dump` remoto não conectava (o
pooler recusava a conexão direta), então o backup foi direcionado, pela API: definições das duas
funções, nulidade das colunas, índices e dados das tabelas afetadas (vazias) em
`Brothers-Labs/pura-forca/backups/supabase-20261218-cpf/`. Pelo mesmo motivo a migration foi
aplicada pela API (`db query`), numa transação que também a registrou no histórico de migrations.
Verificação no banco real numa transação desfeita (5 checagens, sequência intacta, sem resíduo).

Também com autorização, em 16/12/2026: migration `20261217000000_customer_contacts.sql`
(contatos dos pedidos WhatsApp, leitura dos próprios pedidos e listagem de contas para o admin),
com backup anterior em `Brothers-Labs/pura-forca/backups/supabase-20261217/` e verificação no banco
real numa transação desfeita (nenhum resíduo; a sequência dos pedidos não andou).

Aplicado no projeto de produção em 16/12/2026, com autorização: `migration repair` do baseline, as
migrations `20261126010000`, `20261130000000` e `20261216000000`, os seeds `store_settings_structure`,
`whatsapp_order` e `catalog` (41 produtos, estoque fictício), e Site URL
(`https://pura-forca.vercel.app`) e Redirect URLs do Auth. Backup anterior em
`Brothers-Labs/pura-forca/backups/supabase-20261216/`.

1. **Estoque real**: o catálogo entrou com o estoque fictício do Mock Mode (30; 20 em Nutra Gold e
   True). Corrigir antes de vender; hoje só por SQL.
2. **Template de recuperação de senha**: o plano Free não permite editar templates sem SMTP próprio.
   Com o plano Pro ou um SMTP (Resend), aplicar `supabase/templates/recovery.html`; até lá a
   recuperação de senha pelo app não funciona (o e-mail padrão não leva o *token hash*).
3. **Plano Pro do Supabase**: no Free o projeto pausa após 1 semana sem uso e não tem backup diário.
4. ~~**Textos comerciais**~~: resolvido em `feat/whatsapp-only-storefront`. Sem checkout online, a
   vitrine esconde parcelamento, preço no Pix, formas de pagamento e frete grátis; os dados
   (`maximum_installments`, `home_benefits`) ficam no banco para quando o checkout voltar.
   Em `feat/whatsapp-only-sales` (18/12/2026), "Finalizar compra" e as formas de pagamento do
   rodapé saíram também do Mock Mode (comentados no código) e o login não lista mais as contas
   demonstrativas.
5. ~~**Variáveis na Vercel**~~: em 18/12/2026 a produção roda com `production` + `supabase` e vende
   pelo WhatsApp. O `X-Robots-Tag` saiu do `vercel.json` (`chore/production-indexing`). Pendências
   do lançamento (domínio sem DNS, Site URL do Auth, dados legais vazios, estoque) em
   [docs/PRODUCTION_READINESS.md](docs/PRODUCTION_READINESS.md).
6. Decidir pedido de visitante no checkout online: o banco exige `orders.customer_id`.
7. Credenciais Asaas sandbox e de frete para as próximas etapas.

## Débitos técnicos

- CPF sem coluna em `profiles`.
- Busca de produtos carrega o catálogo ativo e filtra no cliente; trocar por RPC quando crescer.
- Política de leitura dos buckets públicos permite listar arquivos.
- Sem Content-Security-Policy.
- Sem testes de banco/RLS com usuários autenticados.
- Fotos dos produtos empacotadas no app (`assets/products`), ainda fora de CDN; sem CDN o Product
  não tem `image` e o Google não exibe resultado enriquecido.
- Deploy Hook da Vercel acionado por webhook do Supabase ainda não configurado: páginas de produto
  só se atualizam a cada deploy ([docs/SEO.md](docs/SEO.md)).
- `gtin` e fim de promoção (`priceValidUntil`) fora do contrato da vitrine.
- `createDependencies` roda duas vezes em StrictMode no desenvolvimento (dois clientes Supabase).
- Arquivos soltos fora do repositório em `Brothers-Labs/pura-forca/` (`package.json`, `src`, `supabase`),
  idênticos aos do repositório; podem ser apagados depois de confirmar que o CLI do Supabase está
  vinculado dentro do repositório.

## Quality gates da última entrega

`feat/home-skeleton-hydration` (19/12/2026): lint, typecheck, 427 testes unitários/integração,
build web, SEO (62 URLs) e 293 testes E2E (4 viewports, nenhum pulado) aprovados localmente; o HTML estático da Home traz o skeleton visível e as
vitrines completas, ocultas, para os buscadores.

`feat/cart-whatsapp-coupon` + `feat/skeleton-loading` (18/12/2026): lint, typecheck, 419 testes
unitários/integração, build web e SEO (62 URLs) aprovados localmente; skeletons conferidos por
captura de tela com latência simulada.

`feat/whatsapp-only-sales` (18/12/2026): lint, typecheck, 328 testes unitários/integração,
build web, geração de SEO e 286 testes E2E (4 viewports, nenhum pulado) aprovados localmente.
`feat/institutional-pages` (17/12/2026): lint, typecheck, 328 testes unitários/integração,
build web sem cache, geração de SEO e 286 testes E2E (4 viewports, nenhum pulado) aprovados
localmente; seed aplicado duas vezes no Supabase local (idempotente) e lido como visitante
(5 páginas publicadas, com as seções).
`feat/admin-full-width-masks` (16/12/2026): lint, typecheck, 320 testes unitários/integração,
build web sem cache, geração de SEO e 285 testes E2E (4 viewports, nenhum pulado) aprovados
localmente; conferência visual do admin em 1440 px (tabela em largura total e calendário).
`feat/optional-whatsapp-cpf` (16/12/2026): lint, typecheck, 294 testes unitários/integração,
build web sem cache, geração de SEO e 282 testes E2E (4 viewports, nenhum pulado) aprovados
localmente; teste SQL `supabase/tests/whatsapp_orders.sql` aprovado no Supabase local (incluindo a
seção 9, CPF opcional) e checagem em produção dentro de transação desfeita aprovada.
`feat/whatsapp-buy-now-green` (16/12/2026): lint, typecheck, 288 testes unitários/integração,
build web sem cache, geração de SEO e 281 testes E2E (4 viewports, nenhum pulado) aprovados
localmente; build em modo Supabase lido do banco de produção (sem escrita) passou em 13 checagens,
incluindo o “Comprar agora” verde e a identificação sem a menção à nota fiscal.
`feat/whatsapp-only-storefront` (16/12/2026): lint, typecheck, 288 testes unitários/integração,
build web sem cache, geração de SEO e 281 testes E2E (4 viewports, nenhum pulado) aprovados
localmente; build em modo Supabase lido do banco de produção (sem nenhuma escrita) passou em 11
checagens de vitrine, produto, rodapé, carrinho lateral e carrinho.
`feat/customer-contacts-dashboard` (16/12/2026): lint, typecheck, 280 testes
unitários/integração, build web sem cache, geração de SEO e 281 testes E2E (4 viewports, nenhum
pulado) aprovados localmente; a migration `20261217000000` passou no Supabase local
(`supabase db reset`, `supabase/tests/whatsapp_orders.sql` com contatos, isolamento e listagem de
contas, e o backfill numa transação desfeita), e o app em modo Supabase apontado para a stack local
passou em 25 de 26 checagens (a que falhou procurava links num grupo do menu recolhido; a captura
confirma o menu). Nada foi aplicado ao projeto remoto.
`feat/supabase-whatsapp-launch` (16/12/2026): lint, typecheck, 267 testes
unitários/integração, build web sem cache, geração de SEO e 280 testes E2E (4 viewports,
nenhum pulado) aprovados localmente; migrations e seeds validados num Postgres local
(`supabase db reset` e `supabase/tests/whatsapp_orders.sql`) antes da produção; no banco de
produção, 24 checagens do fluxo WhatsApp e 9 checagens pelo app apontado para ele.
`feat/whatsapp-launch-readiness` (16/12/2026): lint, typecheck, 262 testes
unitários/integração, build web sem cache, geração de SEO e 280 testes E2E (4 viewports,
nenhum pulado) aprovados localmente; build com as capacidades do Supabase verificado no navegador
(20 checagens de carrinho, produto, checkout, rodapé, menus e admin).
`feat/admin-batch-actions-csv` (16/12/2026): lint, typecheck, 256 testes
unitários/integração, build web sem cache, geração de SEO e 280 testes E2E (4 viewports, nenhum
pulado) aprovados localmente.
`feat/admin-badge-dashboard-validation` (16/12/2026): lint, typecheck, 249 testes
unitários/integração, build web sem cache, geração de SEO e 277 testes E2E (4 viewports, nenhum
pulado) aprovados localmente.
`feat/admin-sticky-save-url-filters` (16/12/2026): lint, typecheck, 238 testes
unitários/integração, build web sem cache, geração de SEO e 273 testes E2E (4 viewports, nenhum
pulado) aprovados localmente.
`feat/admin-navigation-guard-mobile` (16/12/2026): lint, typecheck, 233 testes
unitários/integração, build web sem cache, geração de SEO e 270 testes E2E (4 viewports, nenhum
pulado) aprovados localmente.
`feat/admin-usability` (16/12/2026): lint, typecheck, 233 testes unitários/integração, build web
sem cache, geração de SEO e 267 testes E2E (4 viewports) aprovados localmente.
`feat/whatsapp-orders-lifecycle-backend` (16/12/2026): lint, typecheck, 227 testes
unitários/integração, build web sem cache e 262 testes E2E (4 viewports) aprovados localmente.
A migration `20261216000000_whatsapp_orders.sql` passou em `supabase/tests/whatsapp_orders.sql`
(13 cenários) num Postgres local descartável; nada foi aplicado ao projeto remoto.
`fix/partner-active-benefit-model` passou nos mesmos gates (214 testes, 262 E2E).

## Último commit relevante

- `fix/ci-expo-web-types`: o GitHub Actions falhava no typecheck desde o zoom de imagem porque
  `src/shared/types/expo-env.d.ts` era ignorado pelo `.gitignore`; a regra agora vale só na raiz.
- `feat/admin-collapsible-navigation`: menu do admin com grupos recolhíveis e Minha conta por
  último; administradores veem o mesmo menu na área do cliente.
- `feat/admin-reference-selects`: campos ligados por ID escolhidos pelo nome, com busca, em todos
  os cadastros.
- `fix/admin-full-width-tables`: listagens do admin ocupam toda a largura do card; botões de
  criação com gênero correto ("Nova marca").
- `feat/admin-partner-benefit-models-select`: modalidades autorizadas do parceiro escolhidas num
  select múltiplo.
- `fix/partner-active-benefit-model`: a modalidade vigente do parceiro precisa estar entre as
  autorizadas (schema e formulário).
- `feat/whatsapp-orders-lifecycle-backend`: ciclo de vida dos pedidos WhatsApp (transições,
  conversão com baixa de estoque, expiração em 7 dias, métricas no dashboard) e backend proposto no
  Supabase (tabelas, RPCs com reprecificação e validação do cupom no banco, RLS só para admin).
- `feat/admin-usability`: listagens do admin com busca, ordenação, paginação e cartões no celular;
  campos de referência com teclado, limite de opções e cadastro rápido; formulários avisam sobre
  alterações não salvas; o menu lembra os grupos abertos; estoque da vitrine atualizado após
  converter pedido WhatsApp.
- `feat/admin-navigation-guard-mobile`: menu lateral confirma antes de sair com alterações não
  salvas; admin no celular com ordenação dos cartões, métricas em duas colunas e formulário
  sempre à vista; ações do menu “Ações” rodam depois que ele fecha.
- `feat/admin-sticky-save-url-filters`: Salvar sempre à vista nos formulários do admin; busca,
  ordenação, página e filtro das listagens na URL; filtros rápidos com contagem em produtos,
  cupons, parceiros, pedidos, pedidos WhatsApp e comissões.
- `feat/admin-guard-header-back`: logo do cabeçalho e Voltar/Avançar do navegador (e Voltar do
  Android) confirmam antes de sair com alterações não salvas; o menu lateral voltou a navegar sem
  recarregar a página.
- `feat/admin-badge-dashboard-validation`: contador de pedidos WhatsApp em aberto no menu;
  dashboard com comparação entre períodos (hoje, 7 e 30 dias), ticket médio e conversão do
  WhatsApp; formulários validam antes de salvar, com erro no campo e foco no primeiro.
  O desempenho por período é calculado no app a partir das listas de pedidos; com volume real,
  mover a agregação para um endpoint do backend.
- `feat/admin-batch-actions-csv`: ações em lote (ativar, desativar/suspender, excluir) nos
  cadastros e exportação CSV em todas as listagens do admin. O lote chama o salvamento registro a
  registro; com volume real, um endpoint de lote no backend evita várias requisições.
- `feat/whatsapp-launch-readiness`: primeira entrega só com compra pelo WhatsApp. Capacidades por
  fonte de dados (`src/core/config/backend-capabilities.ts`): no modo Supabase, checkout online,
  cupons, frete, CEP, aviso de estoque, pedidos do cliente, parceiros e as páginas do admin além
  de Pedidos WhatsApp ficam ocultos ou indisponíveis. Ao publicar um domínio no Supabase, ligar a
  capacidade correspondente nesse arquivo.
- `feat/supabase-whatsapp-launch`: vitrine e compra pelo WhatsApp em produção no Supabase.
  Catálogo importado por `scripts/generate-catalog-seed.mjs` (gera `supabase/seeds/catalog.sql`,
  idempotente); seeds listados em `supabase/config.jsonc`. Teste ponta a ponta no banco real
  (24 checagens) e pelo app apontado para ele (9 checagens), com os dados de teste removidos. Os
  testes consumiram os números WA-1001 a WA-1005: o primeiro pedido real será o WA-1006.
- `feat/customer-contacts-dashboard`: cadastro de clientes pelos pedidos WhatsApp
  (`customer_contacts`, CPF como chave, por gatilho), Clientes no admin juntando contas e contatos,
  Dashboard servido pelo Supabase com ticket médio do WhatsApp e "Meus pedidos" com os pedidos
  WhatsApp feitos com login. Migration `20261217000000` aplicada em produção em 16/12/2026.
- `feat/whatsapp-only-storefront`: sem checkout online, a vitrine esconde as ofertas que dependem
  dele (parcelamento, Pix, formas de pagamento, frete grátis) e o carrinho lateral mostra só
  “Comprar pelo WhatsApp”. Regra nos serviços `store` e `home`, guiada por `BackendCapabilities`.
- `feat/whatsapp-buy-now-green`: “Comprar agora” verde sem checkout online, identificação do pedido
  WhatsApp sem a menção à nota fiscal e barra superior oculta quando vazia.
- `feat/optional-whatsapp-cpf`: CPF opcional no pedido WhatsApp (formulário, mensagem, cadastro do
  cliente por e-mail sem CPF) e migration `20261218000000` aplicada em produção.
- `feat/admin-full-width-masks`: admin em largura total, administrador entra no Dashboard, máscara
  de reais nos campos de valor, inteiros só com dígitos e datas de cupons e promoções com máscara e
  calendário.
- `feat/institutional-pages`: textos completos das cinco páginas institucionais, seed
  `supabase/seeds/institutional_pages.sql` (aplicado em produção em 17/12/2026, com autorização)
  e leitura das seções em markdown no mapper do Supabase.

## Próxima tarefa recomendada

Ver [docs/NEXT_STEPS.md](docs/NEXT_STEPS.md): liberar a vitrine no Supabase (com autorização) e decidir
o pedido de visitante antes das Edge Functions de checkout.
