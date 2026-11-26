# Arquitetura

## Visão geral

Aplicação universal Expo (web, Android, iOS) com arquitetura **feature-first** e camadas explícitas.
Toda informação comercial chega às telas por um único caminho:

```
Screen ─► Hook (TanStack Query) ─► Service ─► Repository (interface)
                                                 ├─► Mock*Repository ─► MockDatabase ─► JSON seeds + storage local
                                                 └─► Http*Repository ─► HttpClient ─► API REST
```

- **Screens** (`src/features/*/screens`) compõem componentes; não conhecem dados brutos.
- **Hooks** encapsulam cache, invalidação e estados de carregamento (TanStack Query).
- **Services** validam a entrada com Zod e aplicam regras de negócio (ex.: idempotência do checkout).
- **Repositories** são interfaces de domínio; existem implementações mock e HTTP para cada uma.
- **Rotas** (`app/`) só importam e exportam a screen correspondente.

## Pastas

```
app/                      Rotas do Expo Router (store, admin, auth, conta, parceiros)
src/core/                 config (env Zod), api (http client, query keys), errors, storage, providers
src/features/<feature>/   models · repositories · services · hooks · components · screens · utils · store
src/infrastructure/       repositories/mock · repositories/http · payments · shipping · adapters
src/mocks/                data/*.json (seeds) e seeds.ts (validação dos seeds)
src/shared/               componentes do design system, theme, hooks, utils, assets
tests/                    integração, factories, e2e (Playwright)
```

## Composição e injeção de dependências

`src/core/providers/dependencies.ts` é a **raiz de composição**. A partir do `env`, ela instancia:

- `MockDatabase` + repositórios mock **ou** `HttpClient` + repositórios HTTP;
- o provider de pagamento (`payment-provider.factory.ts`) e o de frete (`shipping-provider.factory.ts`);
- os services de cada feature, expostos às telas por `DependenciesProvider`/`useDependencies()`.

Trocar de Mock Mode para API Mode altera só esse arquivo (via variável de ambiente); telas, hooks e
services permanecem iguais. Não há framework de DI.

## Mock Mode

- `src/mocks/seeds.ts` valida todos os JSONs com Zod na primeira leitura; JSON inválido falha cedo.
- `MockDatabase` mantém as coleções em memória e persiste mutações (pedidos, contas, edições do admin)
  no storage local (`pura-forca:mock-db:v1:*`). Os arquivos empacotados nunca são modificados.
- `MockRuntime` simula latência (`EXPO_PUBLIC_MOCK_LATENCY_MS`).
- Os repositórios mock emulam o backend: autorização por papel/recurso (`mock-session.ts`),
  recálculo de preços no checkout, idempotência, baixa de estoque, comissões de parceiros.
- Cenários de erro determinísticos estão em `mock-runtime.ts` (ver [TESTING.md](TESTING.md)).

## API Mode

- `createHttpClient` aplica timeout, cancelamento (`AbortSignal`), header `Authorization` (nativo),
  `Idempotency-Key`, `credentials: 'include'` (cookies HttpOnly na web) e mapeia o envelope de erro
  padrão para `AppError`.
- Toda resposta é validada com Zod; contratos divergentes geram `INVALID_RESPONSE`.
- Não existe fallback silencioso para dados mockados em API Mode.

## Estado

| Estado | Ferramenta | Persistência |
| --- | --- | --- |
| Dados remotos | TanStack Query | Cache em memória; `queryKeys` centralizadas |
| Carrinho | Zustand (`cart.store.ts`) | localStorage / AsyncStorage |
| Favoritos | Zustand | localStorage / AsyncStorage |
| Sessão | Zustand (`auth.store.ts`) | SecureStore (nativo) / sessionStorage (web, só no mock) |
| Indicação de parceiro | Zustand (`referral.store.ts`) | 30 dias |
| Filtros do catálogo | URL (`useCatalogFilters`) | Compartilhável e recarregável |

## Regras financeiras

- Valores sempre em **centavos inteiros** (`src/shared/utils/money.ts`); funções rejeitam frações.
- A mesma fórmula `calculateTotals` é usada pelo carrinho (exibição) e pelo checkout mock (servidor).
- O checkout envia apenas identificadores e quantidades; preço, cupom, frete e estoque são resolvidos
  do lado do "servidor" e o pedido é criado com os valores recalculados.

## Plataformas

Implementações específicas usam a resolução de extensões do Metro:
`key-value-storage.ts` / `.web.ts`, `secure-storage.ts` / `.web.ts`. Componentes compartilhados não acessam
APIs do navegador diretamente.

## SEO e renderização

- `web.output: "static"`: cada rota é pré-renderizada em HTML no build (`expo export`).
- Rotas indexáveis exportam `loader` (`createStaticLoader`) e, quando dinâmicas,
  `generateStaticParams`: uma página por produto, categoria, marca e página institucional, com o
  conteúdo e os dados estruturados no HTML. Detalhes em [SEO.md](SEO.md).
- `Seo` (title, description, canonical, Open Graph, Twitter) e `JsonLd` (Organization, WebSite,
  BreadcrumbList, Product/Offer), tipados em `src/shared/utils/structured-data.ts`.
- `sitemap.xml` e `robots.txt` são gerados depois do export por `scripts/generate-seo-files.mjs`.

### Pré-renderização com dados

```text
build: generateStaticParams → services → slugs
       loader → services → queryClient.fetchQuery(mesmas queryOptions dos hooks) → dehydrate
HTML:  PrerenderedQueries → hydrate(cache) → screen renderiza com dados + <script> com o snapshot
cliente: lê o <script> só na hidratação → mesmo cache → revalida ao montar (snapshot invalidado)
```

- A composição de leitura usada no build é `createStorefrontServices` (`dependencies.ts`): sem
  sessão, sem storage persistente e sem latência simulada.
- `prerendered-queries.web.tsx` lê `useLoaderData` só no render estático; no navegador lê o snapshot
  do HTML. No Android e no iOS (`prerendered-queries.tsx`) não faz nada e as telas buscam como antes.
- Produto criado depois do build: a Vercel serve o template `[slug]` (só o shell) e a tela busca ao
  vivo. Um novo deploy publica a página indexável.
