# Relatório de testes

Execução local em 26/11/2026 (Windows 11, Node 24), branch `chore/quality-gate-audit`.
Estratégia e cenários em [TESTING.md](TESTING.md).

## Resultado

| Etapa | Comando | Resultado |
| --- | --- | --- |
| Lint | `npm run lint` | Aprovado, sem warnings |
| Typecheck | `npm run typecheck` | Aprovado |
| Unitários e integração | `npx jest --ci` | 132 aprovados, 0 reprovados (19 suítes) |
| Build web | `npm run build:web` | Aprovado |
| End-to-end | `npx playwright test` | 211 aprovados, 0 reprovados (22,9 min) |
| Banco/RLS ao vivo | Sondagem anônima com a chave publicável | 49 tabelas verificadas, sem vazamento (ver [SECURITY_AUDIT.md](SECURITY_AUDIT.md)) |
| CI do GitHub | `.github/workflows/ci.yml` | Não executado: cota de minutos do Actions esgotada |

Não existem testes automatizados de banco (pgTAP) nem de RLS com usuários autenticados. Eles
dependem de um banco local (`supabase start`, com Docker) ou de contas de teste no remoto.

## End-to-end por projeto

| Projeto | Viewport | Testes |
| --- | --- | --- |
| desktop | 1440 × 900 | 60: fluxo de compra (7), acesso e admin (3) e 50 rotas |
| notebook | 1280 × 720 | 50 rotas |
| tablet | 768 × 1024 | 50 rotas |
| mobile | Pixel 7 | 51: navegação mobile (1) e 50 rotas |

As 50 rotas são 24 públicas (5 delas com parâmetros de URL) e 26 autenticadas (cliente, parceiro e
admin).

## Problemas encontrados e corrigidos

| Problema | Como apareceu | Correção |
| --- | --- | --- |
| Erro de hidratação #418 em `/busca?q=` | Novo teste de rotas, nos quatro viewports | `useIsHydrated` aplica o termo após a hidratação |
| Erro de hidratação #418 em `/produtos?...` com filtros | Teste de rotas com parâmetros | Mesmo tratamento em `useCatalogFilters` |

## Testes adicionados nesta entrega

- `tests/e2e/responsive.spec.ts`: 50 rotas × 4 viewports.
- `tests/integration/mock-commerce.test.ts`: preço injetado ignorado; estoque, cupom inválido e
  parcelamento recusados.
- `src/core/config/env.test.ts`: recusa de mock em produção e de chave secreta no bundle.

## Fora do escopo automatizado

- Fidelidade pixel a pixel ao mockup: verificação visual manual. Os testes cobrem quebra de layout,
  não estética.
- Lighthouse e Web Vitals: medir no ambiente publicado com imagens reais.
- Dispositivos nativos (Android e iOS): não testados nesta entrega.
