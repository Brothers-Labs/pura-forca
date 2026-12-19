# Publicação

## Web (site estático)

```bash
npm ci
npm run build:web     # exporta dist/ e gera dist/sitemap.xml e dist/robots.txt
npx expo serve dist   # validação local
```

`dist/` contém uma página HTML por rota estática e templates para rotas dinâmicas
(`/produto/[slug]`, `/categorias/[slug]`, `/marcas/[slug]`, `/pedidos/[id]`, `/institucional/[slug]`).
O host precisa servir o template da rota dinâmica correspondente. O `vercel.json` da raiz já faz
esses rewrites e define comando de build, pasta de saída e cabeçalhos de segurança.

### Demonstração na Vercel (integração Git)

O projeto `pura-forca` da Vercel está ligado ao repositório: cada push em `main` publica em produção
(`pura-forca.vercel.app`) e as demais branches geram previews. Build, pasta de saída e rewrites vêm do
`vercel.json`; em *Settings → Build and Deployment* nenhum campo deve ser sobrescrito (Framework Preset
"Other"). Sem o `vercel.json` na branch publicada, a Vercel não executa o build e responde 404 em todas
as rotas.

Em *Settings → Environment Variables*, ambiente **Production** (que publica `main`), enquanto o site for
demonstração:

| Variável | Valor |
| --- | --- |
| `EXPO_PUBLIC_APP_ENV` | `staging` |
| `EXPO_PUBLIC_DATA_SOURCE` | `mock` |
| `EXPO_PUBLIC_SITE_URL` | `https://pura-forca.vercel.app` |

Variáveis alteradas só valem no próximo deploy (*Deployments → Redeploy*).

### Demonstração na Vercel (CLI)

A Vercel compila o projeto na infraestrutura dela. Pela CLI, o deploy sai da máquina local:

```powershell
npm i -g vercel
vercel login
vercel link                      # cria o projeto na Vercel (uma vez)
vercel env add EXPO_PUBLIC_APP_ENV preview        # valor: staging
vercel env add EXPO_PUBLIC_DATA_SOURCE preview    # valor: mock
vercel env add EXPO_PUBLIC_SITE_URL preview       # URL do preview
vercel                           # publica um preview (não é produção)
```

- `vercel --prod` publica em produção e **só deve ser usado com autorização**.
- O plano Hobby da Vercel é para uso não comercial; a loja vendendo exige o plano Pro ou outro host.
- A integração Git da Vercel com repositórios privados de organização pode exigir plano pago.
- Depois do primeiro preview, confirmar que `/produto/<slug>` e `/pedidos/rastrear` abrem a tela certa.
  Os rewrites dependem de a Vercel servir arquivos com colchetes no nome.

### Variáveis por ambiente

| Ambiente | `EXPO_PUBLIC_APP_ENV` | `EXPO_PUBLIC_DATA_SOURCE` |
| --- | --- | --- |
| Demonstração | `staging` | `mock` |
| Homologação | `staging` | `supabase` (+ URL e chave publicável) |
| Produção | `production` | `supabase` |

O build **falha** com `mock` em `production` (`src/core/config/env.ts`).

Com `supabase`, informe também `EXPO_PUBLIC_SUPABASE_URL` e `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
No lançamento só com WhatsApp, pagamento online, frete e consulta de CEP estão desativados em
`src/core/config/backend-capabilities.ts`: a composição usa implementações indisponíveis, que
recusam chamadas sem acessar a API REST. As variáveis `EXPO_PUBLIC_PAYMENT_PROVIDER` e
`EXPO_PUBLIC_SHIPPING_PROVIDER` não são necessárias nesse modo; valores válidos já cadastrados,
como `asaas` e `melhor-envio`, podem permanecer. Quando as capacidades forem habilitadas, será
necessário configurar e implementar os providers reais.

### Cabeçalhos

`vercel.json` envia HSTS, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`,
e `Permissions-Policy`. O `X-Robots-Tag: noindex, nofollow` saiu no lançamento (18/12/2026): a
indexação passa a ser controlada pelo `robots.txt`, que bloqueia tudo fora de
`EXPO_PUBLIC_APP_ENV=production`, e pela meta `robots` das páginas privadas. Os previews da Vercel
recebem `noindex` da própria Vercel. A Content-Security-Policy fica pendente até os domínios de
Supabase e CDN estarem definidos.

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

O repositório é privado, então o CI consome a cota mensal gratuita de minutos do GitHub Actions da
organização. Quando a cota acaba, o job não inicia ("spending limit"); nesse caso, validar localmente
com `npm run check` e `npm run test:e2e` antes de cada merge.

## Publicação automatizada

Em produção, o Supabase é a única fonte de dados comerciais. PRs validam as migrations; após o merge na main, o GitHub Actions aplica as migrations antes de publicar o frontend. Configuração e recuperação: [Publicação de produção](PUBLICACAO_PRODUCAO.md).
