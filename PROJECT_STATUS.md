# Status do projeto — Pura Força

Atualizado em 16/12/2026. Branch de homologação: `staging`.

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
| Vitrine no Supabase (catálogo, produto, Home)     | Implementada; bloqueada por migration e dados      |
| Supabase Auth e conta do cliente                  | Implementada; aguardando homologação               |
| Quality gate e auditoria                          | Concluída                                          |
| Pedidos, carrinho, cupons e checkout transacional | Não iniciada (Edge Functions)                      |
| Portal de parceiros e admin no Supabase           | Não iniciada                                       |
| Asaas (sandbox), frete, Storage pelo painel       | Não iniciada                                       |
| Demonstração na Vercel                            | Integração Git ativa; aguarda merge em `main`      |
| SEO técnico (pré-renderização, sitemap, robots)   | Concluída (`feat/seo-foundation`); ver SEO.md      |
| Compra pelo WhatsApp (carrinho, admin, banco)     | Implementada (`feat/whatsapp-order`); migration pendente |
| Menu lateral das áreas logadas                    | Concluída (`feat/account-sidebar`)                 |

## Funcionalidades

- **Reais (Supabase)**: leitura de catálogo, Home e configurações; login, cadastro, recuperação e troca
  de senha; perfil e endereços. Leitura dos números de WhatsApp pronta, dependente da migration.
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

1. Aplicar `supabase/migrations/20261126010000_storefront_public_access.sql` (sem ela a listagem de
   produtos falha para visitantes). Antes, `migration repair` do baseline.
2. Aplicar o seed estrutural `supabase/seeds/store_settings_structure.sql`.
3. Cadastrar o catálogo no banco (ainda sem categorias, marcas e produtos). O catálogo real já existe no
   Mock Mode; ver "Catálogo" abaixo.
4. Configurar Site URL, Redirect URLs e template de recuperação no Supabase Auth.
5. Decidir pedido de visitante: o banco exige `orders.customer_id`.
6. Credenciais Asaas sandbox e de frete para as próximas etapas.
7. Aplicar `supabase/migrations/20261130000000_whatsapp_order_channels.sql` e o seed
   `supabase/seeds/whatsapp_order.sql` (compra pelo WhatsApp). Sem eles o painel não aparece no
   modo `supabase`; a edição dos números pelo admin depende do backend REST (`/admin/whatsapp-channels`).
8. Merge de `staging` em `main` e variáveis de ambiente na Vercel (ver
   [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)); até lá `pura-forca.vercel.app` responde 404.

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
- Pendente com autorização: aplicar as migrations `20261130000000_whatsapp_order_channels.sql` e
  `20261216000000_whatsapp_orders.sql` em homologação/produção.

## Próxima tarefa recomendada

Ver [docs/NEXT_STEPS.md](docs/NEXT_STEPS.md): liberar a vitrine no Supabase (com autorização) e decidir
o pedido de visitante antes das Edge Functions de checkout.
