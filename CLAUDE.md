# CLAUDE.md — Pura Força

Instruções para agentes de IA que trabalham neste repositório. Respostas em português do Brasil;
código, identificadores e commits em inglês.

## Contexto

E-commerce universal (Expo SDK 58, Expo Router, React Native Web, TypeScript strict) da Pura Força
Suplementos. Mock Mode (JSON + persistência local) e API Mode (REST) selecionados por
`EXPO_PUBLIC_DATA_SOURCE`. Visão geral em `README.md`; detalhes em `docs/`.

## Regras do projeto

- Fluxo obrigatório: Screen → Hook → Service → Repository (interface) → Mock/HTTP. Componentes nunca
  importam JSON nem repositórios diretamente.
- Composição de dependências só em `src/core/providers/dependencies.ts`.
- Dinheiro sempre em centavos inteiros (`src/shared/utils/money.ts`).
- Todo dado externo validado com Zod (entrada nos services, saída nos repositórios HTTP).
- Rotas em `app/` não têm lógica: exportam a screen da feature e, nas páginas indexáveis, ligam
  `loader` e `generateStaticParams` definidos na feature (`*-prerender.ts`), com a screen envolvida
  por `withPrerenderedQueries`. O `loader` precisa ser `export const loader = ...` no próprio
  arquivo de rota (reexport não é reconhecido pelo Expo). Ver `docs/SEO.md`.
- Textos de UI em português com acentuação correta; nenhum dado comercial hardcoded em componentes.
- Logo: usar somente `assets/brand/pura-forca-logo.webp` (original recortado). Nunca redesenhar.
- Visual fiel ao mockup: sem gradientes, sombras pesadas, glassmorphism, emojis ou animações decorativas.
- Nada de segredos em `EXPO_PUBLIC_*`. Chaves de gateways/Supabase service role só no backend.
- Não afirmar integrações concluídas nem parcerias com marcas sem comprovação.

## Continuidade

- Ler `PROJECT_STATUS.md` no início de cada sessão e atualizá-lo a cada entrega.
- Status por módulo e integração: `docs/BACKEND_IMPLEMENTATION_STATUS.md`. Riscos e checklists:
  `docs/PRODUCTION_READINESS.md`. Ordem de trabalho: `docs/NEXT_STEPS.md`.
- O projeto Supabase remoto é produção: nada de `db push`, `migration repair`, seeds ou escrita sem
  autorização explícita. Leitura e `db dump` são permitidos.
- Valores lidos da URL (query string) só depois da hidratação (`useIsHydrated`); o HTML é
  pré-renderizado sem eles.

## Comandos

`npm run lint` · `npm run typecheck` · `npm test` · `npm run build:web` · `npm run test:e2e` · `npm run check`

## Ambiente

Windows + PowerShell 5.1. O hook global de pre-commit (`~/.codex/git-hooks`) é lento em commits
grandes; não pular hooks. `.env` e `.env.local` são ignorados pelo Git.
