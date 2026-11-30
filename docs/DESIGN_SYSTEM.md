# Design System

## Princípios

Visual comercial, limpo e natural, fiel ao mockup aprovado. Sem glassmorphism, neon, gradientes,
sombras pesadas, animações decorativas, emojis ou ilustrações genéricas. Vermelho apenas na marca e em
indicadores pontuais (contador do carrinho, favorito ativo).

## Tokens (`src/shared/theme`)

| Token | Valor | Uso |
| --- | --- | --- |
| `background` | `#FFFFFF` | Painéis, formulários |
| `backgroundSecondary` | `#F2F2F2` | Fundo das páginas |
| `surface` | `#E9E9E9` | Header, menu, hero, barra de benefícios |
| `productCard` | `#E6E6E6` | Cards de produto |
| `border` / `borderStrong` | `#DADADA` / `#BDBDBD` | Bordas discretas / inputs |
| `textPrimary` / `textSecondary` | `#171A1D` / `#5C5C5C` | Texto |
| `dark` | `#202529` | Top bar, rodapé, botões primários |
| `brandRed` | `#C8102E` | Marca e contadores |

Espaçamentos em escala de 4 (`spacing`), raios moderados (`radius.sm 4`, `md 8`, `lg 14`, `pill` para
botões, como no mockup) e área mínima de toque de 44 px (`layout.minTouchTarget`).

### Tipografia

Roboto Condensed (títulos, menu, preços, botões) e Roboto (texto), escolhidas por proximidade com o
mockup. Variantes em `typography.ts`: `display`, `heading1..3`, `body`, `small`, `caption`, `label`,
`price`, `priceLarge`, `button`, `nav`. Use sempre `AppText`.

### Breakpoints

`mobile < 768 ≤ tablet < 1024 ≤ desktop`. Use `useBreakpoint()` / `useResponsiveValue()`.
Grades de produto calculam colunas pela largura medida (mínimo 2 colunas; até 5 no desktop).

## Componentes (`src/shared/components`)

`AppText`, `Button`, `IconButton`, `TextField`, `FormTextField` (React Hook Form), `Checkbox`,
`RadioOption`, `Chip`, `Badge`, `Price`, `QuantitySelector`, `SmartImage`, `Container`, `Surface`,
`SummaryRow`, `Divider`, `ModalDialog`, `ConfirmDialog`, `Breadcrumb`, `SectionHeader`, `Pagination`,
`LoadingIndicator`, `Skeleton`, `EmptyState`, `ErrorState`, `ToastHost`/`toast`, `Seo`, `JsonLd`.

Estados de foco, hover e pressionado usam `useInteractionState` e mudam apenas cor/borda.

## Logo

- Arquivo original: `assets/brand/pura-forca-logo-original.jpg` (mantido para referência).
- Arquivo em uso: `assets/brand/pura-forca-logo.webp` — **apenas as margens externas foram recortadas**;
  escudo, tipografia, cores e proporções são os originais.
- O fundo escuro texturizado não foi removido porque contornos pretos do escudo e das letras seriam
  perdidos. Solicitar ao cliente a versão vetorial (SVG/PDF) com fundo transparente.
- Ícone do app e favicon: recorte do escudo original (`app-icon.png`, `favicon.png`).

## Como substituir imagens de produtos

As imagens são referenciadas pelo campo `images[].url` dos produtos (ex.:
`products/essential-nutrition/crealift-creatina-creapure-300g-1.webp`). O `AssetResolver` resolve na
ordem:

1. URL absoluta (`https://…`) → carregada remotamente;
2. arquivo local registrado em `src/shared/assets/asset-manifest.ts` (fotos de produtos em
   `product-asset-manifest.ts`);
3. `EXPO_PUBLIC_ASSETS_BASE_URL` + caminho relativo (CDN/Storage);
4. nenhum → placeholder neutro "Imagem em breve".

Para fotos locais: salve em `assets/products/<marca>/<slug>-<posição>.webp` e registre a chave no
`product-asset-manifest.ts`. Para CDN: defina `EXPO_PUBLIC_ASSETS_BASE_URL`. Nenhum componente muda.
Use WebP (qualidade 80–90, ~1000 px no maior lado).

## Como configurar banners

Edite `src/mocks/data/banners.json` (ou use **Administração → Banners**):
`placement` (`hero`/`secondary`), `title`, `subtitle`, `desktopImage`, `mobileImage`, `productImage`,
`imageAlt`, `buttonLabel`, `action` (`category`, `product`, `brand`, `search`, `offers`, `internal`),
`position`, `active`, `startsAt`, `endsAt`. Banners sem imagem resolvível são exibidos apenas com texto.
O carrossel respeita "reduzir movimento", pausa ao interagir e aceita swipe.

## Como alterar a identidade visual

1. Cores e tipografia: `src/shared/theme/*`.
2. Logo: substitua `assets/brand/pura-forca-logo.webp` e ajuste `logoAspectRatio` em `asset-manifest.ts`.
3. Textos comerciais (top bar, benefícios, rodapé): `store-settings.json`, `benefits.json`, `navigation.json`.
