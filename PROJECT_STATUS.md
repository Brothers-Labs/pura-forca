# Status do projeto — Pura Força

Atualizado em 26/11/2026. Branch de homologação: `staging`.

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
| Pedidos, carrinho, cupons e checkout transacional | Não iniciada (Edge Functions)                      |
| Portal de parceiros e admin no Supabase           | Não iniciada                                       |
| Asaas (sandbox), frete, Storage pelo painel       | Não iniciada                                       |
| Publicação na Vercel                              | Não iniciada                                       |

## Funcionalidades

- **Reais (Supabase)**: leitura de catálogo, Home e configurações; login, cadastro, recuperação e troca
  de senha; perfil e endereços.
- **Mockadas**: todo o fluxo em Mock Mode, incluindo carrinho, cupons, frete, checkout, pagamentos,
  pedidos, parceiros e admin.
- **Somente contrato REST**: pedidos, carrinho, cupons, checkout, pagamentos, parceiros e admin no
  modo `supabase`.

## Bloqueios (dependem de autorização)

1. Aplicar `supabase/migrations/20261126010000_storefront_public_access.sql` (sem ela a listagem de
   produtos falha para visitantes). Antes, `migration repair` do baseline.
2. Aplicar o seed estrutural `supabase/seeds/store_settings_structure.sql`.
3. Cadastrar o catálogo (o banco não tem categorias, marcas nem produtos).
4. Configurar Site URL, Redirect URLs e template de recuperação no Supabase Auth.
5. Credenciais Asaas sandbox e de frete para as próximas etapas.

## Débitos técnicos

- CPF sem coluna em `profiles`.
- Busca de produtos carrega o catálogo ativo e filtra no cliente; trocar por RPC quando crescer.
- Política de leitura dos buckets públicos permite listar arquivos.
- `createDependencies` roda duas vezes em StrictMode no desenvolvimento (dois clientes Supabase).

## Quality gates da última entrega

Lint, typecheck, 127 testes unitários/integração, build web e 11 testes E2E aprovados localmente.
O CI do GitHub roda em pushes para `staging`; o resultado não foi conferido daqui (`gh` indisponível).

## Próxima tarefa recomendada

Após a autorização dos itens 1 a 3: homologar a vitrine em modo `supabase` e iniciar as Edge
Functions de carrinho e checkout (validação de preço, estoque e cupom no servidor).
