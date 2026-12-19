# SEO técnico

Como a loja chega ao Google com conteúdo completo e o que ainda depende de dados ou de decisão.

## Estratégia

O site é exportado como HTML estático (`web.output: "static"`). Cada página indexável é gerada no
build **já com o conteúdo**: nome, preço, descrição, listagens, rodapé com categorias, metatags e
dados estruturados. O robô do Google lê tudo sem executar JavaScript.

```text
npm run build:web
 ├─ expo export
 │   ├─ generateStaticParams  → services → slugs ativos (produtos, categorias, marcas, institucionais)
 │   ├─ loader (por página)   → services → queryClient.fetchQuery(...) → dehydrate
 │   └─ render                → PrerenderedQueries → hydrate → tela com dados
 │                              + <script id="prerendered-queries" type="application/json">
 └─ scripts/generate-seo-files.mjs → sitemap.xml, robots.txt, logo público
```

- Loaders e hooks usam as **mesmas** `queryOptions` (`productQueries`, `catalogQueries`,
  `storeQueries`, `homeQueries`). O cache da hidratação é idêntico ao do HTML, sem divergência.
- O navegador lê o snapshot do `<script id="prerendered-queries">` **só durante a hidratação** e
  nunca chama `useLoaderData`: a chave do loader inclui a query string, então filtros, ordenação e
  links com `?utm_` suspenderiam a rota esperando uma requisição. Depois da hidratação, filtros e
  navegação buscam pelos hooks, com skeleton e `ErrorState`, como antes.
- O HTML é gerado sem viewport (largura 0, layout mobile). Partes que dependem da largura da janela
  ou de uma medição (`onLayout`) ficam no HTML, mas ocultas, atrás de um skeleton
  (`DeferredContent`): a Home até a hidratação; vitrines e grades até medir a largura. O robô lê o
  conteúdo completo e o visitante não vê o layout quebrado.
- O snapshot entra no cache marcado como invalidado (`stale-snapshot.ts`): o HTML não muda, mas cada
  query revalida ao montar, por mais recente que seja o build. Preço, estoque e edições do painel
  aparecem sempre da fonte ao vivo.
- Falha de dados no build **derruba o build** (`fetchQuery`), em vez de publicar página vazia.
- Android e iOS não usam o snapshot (`prerendered-queries.tsx` só renderiza a tela).

### Páginas pré-renderizadas

| Rota | Loader | Conteúdo no HTML |
| --- | --- | --- |
| `/` | `homeLoader` | Vitrines, banners, marcas, Organization, WebSite |
| `/produtos`, `/ofertas` | `allProductsLoader`, `offersLoader` | Primeira página da listagem |
| `/categorias/[slug]` | `categoryLoader` | Listagem da categoria ou subcategoria |
| `/marcas/[slug]` | `brandLoader` | Listagem da marca |
| `/produto/[slug]` | `productDetailLoader` | Produto, avaliações, relacionados, FAQ, Product/Offer |
| `/institucional/[slug]` | `institutionalPageLoader` | Texto da página |
| `/atendimento` | `supportPageLoader` | Contatos e FAQ |
| `/parceiros` | `storefrontShellLoader` | Conteúdo estático e rodapé |

Toda página da vitrine também recebe o "shell": configurações da loja, navegação e árvore de
categorias (rodapé, preços com Pix e parcelamento).

### Atualização do catálogo (Deploy Hook)

As páginas refletem o catálogo do momento do build. Para publicar mudanças de produto, preço ou
estoque nas páginas indexáveis:

1. Vercel → *Settings → Git → Deploy Hooks*: criar um hook para a branch `main`.
2. Supabase → *Database → Webhooks*: em `INSERT/UPDATE/DELETE` de `products`, `product_variants`,
   `product_images`, `categories`, `brands` e `institutional_pages`, chamar a URL do hook (POST).
3. Para não disparar um build por linha alterada, agrupar: chamar o hook a partir de uma Edge
   Function com *debounce* (ex.: no máximo um deploy a cada 10 minutos).

A URL do Deploy Hook é um segredo: fica só no Supabase (secrets da Edge Function), nunca em
`EXPO_PUBLIC_*` nem no repositório.

Entre o cadastro e o próximo deploy, um produto novo abre normalmente: a Vercel serve o template
`produto/[slug]` (rewrites em `vercel.json`), que traz só o shell, e a tela busca os dados no
navegador. Uma categoria nova fica em carregamento até a árvore ao vivo confirmar que existe, em vez
de sair como "não encontrada" com `noindex`. Elas só entram no sitemap e no HTML indexável depois do
deploy.

O cabeçalho é renderizado pelo layout antes da rota e sai sem os dados no HTML (menu de categorias
vazio até hidratar). Os links de categoria rastreáveis estão no rodapé, que é pré-renderizado.

## Metadados

| Item | Onde |
| --- | --- |
| `<title>`, description, canonical | `Seo` (`src/shared/components/seo.tsx`) |
| Open Graph e `twitter:card` | `Seo`; `summary_large_image` quando há imagem pública |
| `og:image` de produto | Primeira foto com URL pública (CDN ou absoluta) |
| `noindex` | Busca interna, rastreio de pedido, carrinho, checkout, conta, portal e admin |
| H1 único | Uma por página; na Home é visualmente oculto (o mockup não tem título visível) |
| `alt` | `SmartImage` exige `alt`; o E2E falha se algum `<img>` da Home, da listagem ou do produto vier sem ele |

No export estático do SDK 58, o `expo-router/head` (Helmet) não é serializado no HTML. Na web, o
`DocumentHead` renderiza `<title>`, `<meta>` e `<link>` diretamente, e o React 19 os move para o
`<head>`. Telas mantidas montadas pela pilha de navegação não emitem tags (`useIsFocused`).

## Dados estruturados

Tipos e construtores em `src/shared/utils/structured-data.ts`; produto em
`src/features/products/utils/product-structured-data.ts`.

| Tipo | Página |
| --- | --- |
| `Organization` (nome, URL, logo, slogan, redes) | Home |
| `WebSite` (nome do site nos resultados) | Home |
| `BreadcrumbList` (níveis sem página própria, como "Marcas", ficam de fora) | Toda página com `Breadcrumb` |
| `Product` + `Offer` (preço BRL, disponibilidade, condição, vendedor) | Produto |

Ausências deliberadas, porque declarar dado falso viola as diretrizes do Google:

| Campo | Motivo | Para liberar |
| --- | --- | --- |
| `image` do produto | Fotos oficiais ainda não publicadas | Publicar as fotos em CDN e configurar `EXPO_PUBLIC_ASSETS_BASE_URL` |
| `gtin` | Não existe no modelo nem no banco | Coluna `gtin` em `products`/`product_variants` (migration) e mapeamento |
| `priceValidUntil` | O contrato da vitrine não expõe o fim da promoção | Expor `promotion.endsAt` no produto |
| `aggregateRating`/`review` | Sem avaliações verificadas | Avaliações reais moderadas |
| `SearchAction` | O Google aposentou a caixa de busca de sitelinks; `/busca` é `noindex` | — |

Sem `image`, o Google não exibe o resultado enriquecido de produto. As fotos são o próximo passo de
maior impacto.

## Sitemap e robots

`scripts/generate-seo-files.mjs` roda depois do `expo export` e lê o `dist/`:

- **Sitemap**: o `canonical` de cada HTML indexável (sem `noindex`, fora das áreas privadas, sem
  templates `[slug]` nem duplicatas de grupo `(store)`), com a `og:image` como sitemap de imagem.
  Reflete exatamente o que foi publicado.
- **robots.txt**: fora de `EXPO_PUBLIC_APP_ENV=production` bloqueia tudo (`Disallow: /`). Em
  produção libera a vitrine, bloqueia áreas privadas e aponta o sitemap.
- Copia o logo original para `/brand/pura-forca-logo.webp` (URL estável para `og:image` e
  `Organization.logo`).

Lógica testada em `scripts/seo-files.test.ts`. Requer Node 22.18+ (`engines`).

## Lançamento (checklist)

- [ ] `EXPO_PUBLIC_APP_ENV=production` e `EXPO_PUBLIC_SITE_URL` com o domínio definitivo.
- [x] Remover `X-Robots-Tag: noindex, nofollow` do `vercel.json` (18/12/2026).
- [ ] Domínio próprio com redirecionamento 301 de `www` e de `*.vercel.app`.
- [ ] Fotos oficiais em CDN (`EXPO_PUBLIC_ASSETS_BASE_URL`).
- [ ] Deploy Hook ligado ao webhook do Supabase.
- [ ] Google Search Console: propriedade de domínio, envio do `sitemap.xml`, inspeção de URL.
- [ ] Teste de resultados enriquecidos (Rich Results Test) em uma página de produto.
- [ ] Google Merchant Center (listagens gratuitas) depois de `image` e `gtin`.

## Testes

| Arquivo | Cobre |
| --- | --- |
| `tests/integration/prerender.test.ts` | Loaders: chaves iguais às dos hooks, JSON seguro, template, slug inexistente |
| `src/shared/utils/structured-data.test.ts` | BreadcrumbList, WebSite, Organization, escape de `<` |
| `src/features/products/utils/product-structured-data.test.ts` | Product/Offer, disponibilidade, imagens |
| `src/features/catalog/utils/catalog-scope.test.ts` | Escopo de categoria, subcategoria e marca |
| `scripts/seo-files.test.ts` | Sitemap, robots, filtro de páginas |
| `tests/e2e/seo.spec.ts` | HTML bruto, títulos/descrições/H1 únicos, `alt`, hidratação (também com `?utm_`), navegação e ordenação sem loaders, template |
