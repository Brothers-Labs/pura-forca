# Publicação

## Web (site estático)

```bash
npm ci
npm run build:web     # gera public/sitemap.xml e exporta dist/
npx expo serve dist   # validação local
```

`dist/` contém uma página HTML por rota estática e templates para rotas dinâmicas
(`/produto/[slug]`, `/categorias/[slug]`, `/marcas/[slug]`, `/pedidos/[id]`, `/institucional/[slug]`).
O host precisa servir o template da rota dinâmica correspondente. Em hosts estáticos genéricos,
configure rewrites, por exemplo (Vercel, `vercel.json`):

```json
{
  "cleanUrls": true,
  "rewrites": [
    { "source": "/produto/:slug", "destination": "/produto/[slug].html" },
    { "source": "/categorias/:slug", "destination": "/categorias/[slug].html" },
    { "source": "/marcas/:slug", "destination": "/marcas/[slug].html" },
    { "source": "/institucional/:slug", "destination": "/institucional/[slug].html" },
    { "source": "/pedidos/:id", "destination": "/pedidos/[id].html" }
  ]
}
```

Variáveis de produção (somente públicas): `EXPO_PUBLIC_APP_ENV=production`,
`EXPO_PUBLIC_DATA_SOURCE=api`, `EXPO_PUBLIC_API_URL`, `EXPO_PUBLIC_SITE_URL`.
Não publicar em produção com `EXPO_PUBLIC_DATA_SOURCE=mock`.

Cabeçalhos recomendados: `Strict-Transport-Security`, `Content-Security-Policy`,
`X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`.

## Android e iOS

O projeto é universal. Para gerar binários com EAS:

```bash
npm i -g eas-cli
eas login
eas build:configure
eas build --platform android   # AAB para a Play Store
eas build --platform ios       # IPA para a App Store (conta Apple Developer)
```

Identificadores: `br.com.puraforca.app` (ver `app.config.ts`). Antes de publicar: ícones definitivos
(vetor da logo), telas de splash, política de privacidade publicada, revisão das permissões e testes
em dispositivos reais.

## CI

`.github/workflows/ci.yml` executa instalação com lockfile, lint, typecheck, testes, build web e E2E.
