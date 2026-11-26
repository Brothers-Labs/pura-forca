# `pura-forca-seo-foundation` — Fundação de SEO técnico

**Concluído em:** 26/11/2026
**Repositório:** `Brothers-Labs/pura-forca`
**Branch:** `feat/seo-foundation` → `staging`
**Demanda original:** pedido direto na sessão (`/implement`), sem arquivo de demanda

## 1. Objetivo

O HTML pré-renderizado de cada página indexável contém o conteúdo e os dados estruturados, sem
depender de JavaScript.

## 2. Contexto

Antes, as rotas dinâmicas eram exportadas como um único template (`produto/[slug].html`) sem dados,
e todo o catálogo era carregado no navegador. Durante a implementação apareceu um problema mais
grave: no export estático do SDK 58 o `expo-router/head` (Helmet) não é serializado, então
**nenhuma página tinha `<title>`, description, canonical nem JSON-LD no HTML**.

## 3. Arquitetura utilizada

Detalhes em [SEO.md](../SEO.md) e [ARCHITECTURE.md](../ARCHITECTURE.md#pré-renderização-com-dados).

### Decisões arquiteturais

| # | Contexto | Decisão | Alternativas descartadas | Consequência |
| --- | --- | --- | --- | --- |
| D1 | Dados no HTML estático | `createStaticLoader` + `generateStaticParams`, prefetch pelos services com as mesmas `queryOptions` dos hooks | SSR (`output: "server"`); Next.js à parte | Uma página por slug; atualização por deploy |
| D2 | `HydrationBoundary` adia queries já criadas pelo cabeçalho | `hydrate()` dentro da rota | `HydrationBoundary` | Cabeçalho sem dados no HTML; rodapé com dados |
| D3 | Chave do `useLoaderData` inclui a query string | Navegador lê o snapshot de um `<script>` só na hidratação | `useLoaderData` no cliente | Filtros e navegação não esperam loaders |
| D4 | Snapshot do build parecia fresco logo após o deploy | Hidratar como invalidado | Confiar no `staleTime` | Revalidação garantida ao montar |
| D5 | Helmet não serializado no SDK 58 | Tags diretas na web (React 19 move para o `<head>`), guardadas por `useIsFocused` | `generateMetadata` por rota (duplicaria os loaders) | Metadados corretos no HTML e na navegação |
| D6 | Sitemap gerado de seeds | Gerado do `dist/` exportado (canonical das páginas indexáveis) | Consultar o catálogo de novo no script | Sitemap = páginas publicadas |

## 4. Arquivos alterados

Principais (lista completa: `git diff --name-status staging...feat/seo-foundation`):

| Status | Arquivo | O que mudou |
| --- | --- | --- |
| A | `src/core/prerender/*` | Loader, hidratação web/nativa, snapshot invalidado |
| A | `src/features/*/screens/*-prerender.ts` | Loaders e params por página |
| A | `src/shared/components/document-head(.web).tsx` | Tags no `<head>` por plataforma |
| A | `src/shared/utils/structured-data.ts`, `site-url.ts` | JSON-LD tipado e URL absoluta |
| A | `src/features/products/utils/product-structured-data.ts` | Product/Offer |
| A | `src/features/catalog/utils/catalog-scope.ts` | Escopo de categoria/marca compartilhado |
| A | `scripts/seo-files.ts`, `scripts/generate-seo-files.mjs` | Sitemap, robots e logo público |
| M | `src/core/providers/dependencies.ts` | `createStorefrontServices` para o build |
| M | Hooks de vitrine | `queryOptions` compartilhadas |
| M | `StoreRepository` (+ mock, HTTP, Supabase) | `listInstitutionalPageSlugs` |
| M | `app/(store)/*` (9 rotas) | `loader`, `generateStaticParams`, `withPrerenderedQueries` |
| M | `catalog-url-state.ts` | Correção: subcategoria listava a categoria-mãe inteira |
| D | `scripts/generate-sitemap.mjs`, `public/robots.txt`, `public/sitemap.xml` | Substituídos pela geração pós-export |

## 5. Banco e migrations

Nenhuma alteração de banco. Nenhuma escrita no Supabase remoto.

## 6. APIs

| Método | Rota | Autenticação | Ownership | Novo/Alterado |
| --- | --- | --- | --- | --- |
| GET | `/store/pages` | Pública | — | Novo no contrato REST (slugs publicados) |

Supabase: leitura de `institutional_pages.slug` com `active = true` (já permitida ao visitante).

## 7. Frontend

| Tela / Componente | O que faz | Estados tratados |
| --- | --- | --- |
| Home, listagens, categoria, marca, produto, institucional, atendimento, parceiros | Conteúdo no HTML estático | Carregamento, vazio, erro e sucesso inalterados |
| Categoria (template) | Carregamento enquanto a árvore é a do build | Evita "não encontrada" + `noindex` indevido |
| Busca, rastreio de pedido | `noindex` | — |
| `MessageState` | Título em H2 | Evita H1 extra em estados vazios e de erro |

## 8. Texto ao usuário (UTF-8 e acentuação)

| Item | Resultado |
| --- | --- |
| Detector executado | `check-text-quality.ps1 -Path <repo> -Since staging` (59 arquivos) |
| Achados P1 no início | 0 |
| Achados P1 ao final | 0 |
| Mojibake corrigido | Nenhum no repositório |
| Causa raiz da corrupção | O `.env.local` da máquina de desenvolvimento tem `EXPO_PUBLIC_APP_NAME="Pura ForÃ§a"`; fora do Git, não afeta a Vercel |

## 9. Segurança

- Autenticação: não alterada. O cliente Supabase do build é anônimo, sem sessão nem renovação de token.
- Autorização e ownership: só leitura pública da vitrine (RLS existente).
- Validação de entrada: os slugs vêm dos services; parâmetro de template é reconhecido e ignorado.
- Dados sensíveis: JSON-LD e snapshot escapam `<`; nenhum dado privado é pré-renderizado.
- Segredos: nenhum. A URL do Deploy Hook (futuro) deve ficar só nos secrets do Supabase.

## 10. Auditoria e observabilidade

O build imprime o número de URLs do sitemap e se o robots libera ou bloqueia. Falha de dados no
build interrompe o deploy.

## 11. Testes

| Gate | Comando | Exit | Resultado |
| --- | --- | --- | --- |
| Lint | `npm run lint` | 0 | Sem avisos |
| Typecheck | `npm run typecheck` | 0 | Sem erros |
| Unit/integração | `npm test` | 0 | 24 suítes, 169 testes |
| Build | `npm run build:web` | 0 | 52 URLs no sitemap |
| E2E | `npm run test:e2e` | 0 | 224 testes, 4 viewports |
| Texto | `check-text-quality.ps1` | 0 | 0 P1 |

### Testes adicionados

| Arquivo | O que cobre |
| --- | --- |
| `tests/integration/prerender.test.ts` | Loaders, chaves, JSON, template, slug inexistente, snapshot invalidado |
| `src/shared/utils/structured-data.test.ts` | BreadcrumbList, WebSite, Organization, escape |
| `src/features/products/utils/product-structured-data.test.ts` | Product/Offer |
| `src/features/catalog/utils/catalog-scope.test.ts` | Escopos de catálogo |
| `scripts/seo-files.test.ts` | Sitemap e robots |
| `tests/e2e/seo.spec.ts` | HTML bruto, unicidade, `alt`, hidratação, navegação, ordenação, `?utm_`, template |

### Critérios de aceite

| ID | Critério | Atendido | Evidência |
| --- | --- | --- | --- |
| CA01 | Um HTML por slug ativo, pela camada de Service | Sim | `prerender.test.ts`; `dist/produto/*.html` |
| CA02 | Produto com nome, preço e JSON-LD no HTML bruto | Sim | `seo.spec.ts` |
| CA03 | Home e listagens com conteúdo | Sim | `prerender.test.ts`, auditoria do `dist/` |
| CA04 | Sitemap com imagens e robots por ambiente | Sim | `seo-files.test.ts`, `seo.spec.ts` |
| CA05 | JSON-LD tipado | Sim | `structured-data.ts` (sem `Record<string, unknown>`) |
| CA06 | Título/descrição únicos, H1 único, `og:image`, `twitter:card`, `alt` | Sim (`og:image` de produto depende das fotos) | `seo.spec.ts` |
| CA07 | Testes unitários e E2E | Sim | Seção 11 |
| CA08 | `docs/SEO.md` e `PROJECT_STATUS.md` | Sim | Este commit |

## 12. Comandos executados

```powershell
npm run lint; npm run typecheck; npm test
npm run build:web
npm run test:e2e
.ai-team\scripts\check-text-quality.ps1 -Path <repo> -Since staging
```

## 13. Como testar manualmente

1. `npm run build:web` e `node scripts/serve-static.mjs dist 4173`.
2. `curl http://localhost:4173/produto/creatina-max-titanium-300g`: o HTML traz nome, preço, `<title>`
   e `application/ld+json`.
3. Abrir a página no navegador, trocar ordenação em `/produtos` e navegar até um produto: sem
   requisições a `/_expo/loaders`.
4. Conferir `dist/sitemap.xml` e `dist/robots.txt`.

## 14. Como fazer rollback

```powershell
git -C <repo> revert <hash-do-merge>
```

## 15. Limitações conhecidas

| # | Limitação | Impacto | Encaminhamento |
| --- | --- | --- | --- |
| L1 | Sem fotos públicas, Product não tem `image` | Sem resultado enriquecido | Fotos em CDN |
| L2 | Páginas só se atualizam a cada deploy | Produto novo fora do sitemap até o deploy | Deploy Hook + webhook do Supabase (SEO.md) |
| L3 | Cabeçalho sem dados no HTML | Menu de categorias só após hidratar | Rodapé cobre os links |
| L4 | Snapshot embutido duas vezes (Expo + `<script>` próprio) | HTML maior (compressão reduz) | Avaliar em upgrade do Expo |
| L5 | `gtin` e `priceValidUntil` ausentes | Campos recomendados | Contrato e migration |

## 16. Melhorias futuras

| ID | Severidade | Descrição |
| --- | --- | --- |
| R08 | P3 | `og:site_name` usa `EXPO_PUBLIC_APP_NAME`; `Organization.name` usa o nome das configurações |

## 17. Branches

| Repositório | Branch | Base |
| --- | --- | --- |
| `Brothers-Labs/pura-forca` | `feat/seo-foundation` | `staging` |

## 18. Commits

| Hash | Mensagem |
| --- | --- |
| `1eb3fb1` | fix(catalog): keep the subcategory scope in listing queries |
| `fdc4604` | feat(seo): prerender indexable pages with their content and structured data |
| (ver `git log`) | docs(seo): document the prerendering strategy and launch checklist |

## 19. Pull Requests

PR não criado (sem autorização de push nesta demanda; `gh` não instalado). Compare:
`https://github.com/Brothers-Labs/pura-forca/compare/staging...feat/seo-foundation?expand=1`
