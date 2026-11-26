# Pura Força — E-commerce Platform

**Produtos originais direto de fábrica** · [puraforca.com.br](https://puraforca.com.br)

Plataforma de e-commerce universal (web, Android e iOS) da Pura Força Suplementos, construída com
Expo, React Native e TypeScript strict. A primeira entrega é web, com o catálogo, o carrinho, o checkout,
a conta do cliente, o portal de parceiros e o painel administrativo funcionando em **Mock Mode**, além
de contratos prontos para **API Mode**.

> Status atual e o que é real, mockado ou pendente: [docs/IMPLEMENTATION_STATUS.md](docs/IMPLEMENTATION_STATUS.md).

## Identidade visual

- A logo original do cliente é usada sem alterações (apenas as margens externas do arquivo foram
  recortadas). O fundo escuro texturizado faz parte da arte; uma versão vetorial/transparente deve ser
  fornecida pelo cliente.
- O layout segue o mockup aprovado: branco, cinza-claro e preto, com vermelho pontual.
- Tokens centralizados em `src/shared/theme`. Detalhes em [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md).

## Stack

| Camada | Tecnologias |
| --- | --- |
| Core | Expo SDK 58, React Native 0.88, React 19.3, Expo Router (saída web estática), React Native Web |
| Dados e estado | TanStack Query, Zustand, React Hook Form, Zod |
| Interface | StyleSheet + design tokens, Expo Image, Lucide, Safe Area Context |
| Persistência | AsyncStorage (nativo), localStorage (web), SecureStore (sessão nativa) |
| Qualidade | ESLint, Prettier, TypeScript strict, Jest, Testing Library, Playwright, GitHub Actions |

## Primeiros passos

Pré-requisitos: Node.js 22+ e npm.

```bash
npm ci
cp .env.example .env
npm run web
```

Contas demonstrativas (senha `Demo@1234`):

| Perfil | E-mail |
| --- | --- |
| Cliente | `cliente@demo.puraforca.com.br` |
| Parceiro (academia) | `parceiro@demo.puraforca.com.br` |
| Administrador | `admin@demo.puraforca.com.br` |

### Scripts

| Script | Descrição |
| --- | --- |
| `npm run start` / `web` / `android` / `ios` | Servidor de desenvolvimento do Expo |
| `npm run lint` | ESLint sem warnings permitidos |
| `npm run typecheck` | TypeScript strict |
| `npm run test` | Testes unitários e de integração (Jest) |
| `npm run build:web` | Gera `public/sitemap.xml` e exporta o site estático em `dist/` |
| `npm run test:e2e` | Playwright contra o build estático (`dist/`) |
| `npm run check` | Lint, typecheck, testes e build |

### Variáveis de ambiente

Todas as variáveis `EXPO_PUBLIC_*` vão para o bundle do cliente: **nunca coloque segredos nelas**.

| Variável | Uso |
| --- | --- |
| `EXPO_PUBLIC_DATA_SOURCE` | `mock` (JSON + persistência local) ou `api` (REST) |
| `EXPO_PUBLIC_API_URL` | URL base da API REST |
| `EXPO_PUBLIC_PAYMENT_PROVIDER` | `mock`, `asaas`, `mercado-pago`, `pagarme` |
| `EXPO_PUBLIC_SHIPPING_PROVIDER` | `mock`, `melhor-envio`, `frenet` |
| `EXPO_PUBLIC_SITE_URL` | Base das URLs canônicas e do sitemap |
| `EXPO_PUBLIC_ASSETS_BASE_URL` | CDN opcional para imagens de produtos |
| `EXPO_PUBLIC_MOCK_LATENCY_MS` | Latência simulada no Mock Mode |

## Arquitetura

```
Screen → Hook (TanStack Query) → Service (validação Zod + regras) → Repository (interface)
       → Mock Repository (JSON + persistência local) | HTTP Repository (REST)
```

- `app/`: rotas enxutas do Expo Router que apenas delegam às features.
- `src/features/*`: models (Zod), repositories (contratos), services, hooks, components e screens.
- `src/infrastructure/*`: implementações mock e HTTP, providers de pagamento e frete, adapters.
- `src/core/*`: configuração, HTTP client, erros, storage por plataforma, composição de dependências.
- `src/mocks/data/*.json`: seeds estáticos; nunca são alterados em tempo de execução.

Detalhes em [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Documentação

| Documento | Conteúdo |
| --- | --- |
| [ARCHITECTURE](docs/ARCHITECTURE.md) | Camadas, injeção de dependências, Mock/API Mode, decisões |
| [DESIGN_SYSTEM](docs/DESIGN_SYSTEM.md) | Tokens, componentes, imagens, banners, identidade visual |
| [DATA_MODELS](docs/DATA_MODELS.md) | Entidades, relacionamentos e modelo PostgreSQL sugerido |
| [API_CONTRACTS](docs/API_CONTRACTS.md) e [openapi.yaml](docs/openapi.yaml) | Contratos REST |
| [BACKEND_INTEGRATION](docs/BACKEND_INTEGRATION.md) | Como trocar Mock Mode por API Mode |
| [PAYMENT_INTEGRATION](docs/PAYMENT_INTEGRATION.md) | Providers e integração com Asaas |
| [SHIPPING_INTEGRATION](docs/SHIPPING_INTEGRATION.md) | Frete, Melhor Envio, Frenet |
| [SECURITY](docs/SECURITY.md) | Modelo de ameaças e controles |
| [TESTING](docs/TESTING.md) | Estratégia e cenários simuláveis |
| [DEPLOYMENT](docs/DEPLOYMENT.md) | Publicação web, Android e iOS |
| [ROADMAP](docs/ROADMAP.md) | Próximas etapas |
| [IMPLEMENTATION_STATUS](docs/IMPLEMENTATION_STATUS.md) | O que está pronto, mockado ou pendente |

## Avisos importantes

- Preços, estoques, avaliações e condições comerciais dos seeds são **demonstrativos**.
- Marcas citadas são exemplos de catálogo; nenhuma parceria oficial é afirmada.
- Nenhum pagamento real é processado no Mock Mode; códigos Pix e boletos são explicitamente sem valor.
- O frontend não é fonte de verdade financeira: preços, cupons, frete e estoque são recalculados no servidor.
