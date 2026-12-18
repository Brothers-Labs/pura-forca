# Prontidão para produção

Atualizado em 18/12/2026.

A loja está **no ar para vender pelo WhatsApp**: `pura-forca.vercel.app` roda em
`EXPO_PUBLIC_APP_ENV=production` com `EXPO_PUBLIC_DATA_SOURCE=supabase`. O cliente monta o carrinho,
se identifica e o pedido é registrado no banco antes de abrir a conversa; a equipe acompanha em
Pedidos WhatsApp no admin. O checkout online (cartão, Pix e boleto pelo site), o cálculo de frete e os
cupons do site ficam desligados até terem backend.

## Situação por ambiente

| Ambiente | Configuração | Situação |
| --- | --- | --- |
| Produção (`main`) | `production` + `supabase` | No ar; venda pelo WhatsApp; domínio pendente |
| Previews (demais branches) | `staging` + `mock` | Demonstração com dados fictícios, fora dos buscadores |

Proteções ativas:

- O build recusa `mock` em `production` e chaves secretas do Supabase em `EXPO_PUBLIC_*`.
- Sem checkout online, a vitrine esconde parcelamento, preço no Pix, frete grátis e formas de
  pagamento (`BackendCapabilities`); "Finalizar compra" e as formas de pagamento do rodapé estão
  comentadas no código para voltar com o checkout online.
- Indexação: o `robots.txt` só libera a vitrine em produção; carrinho, checkout, conta e admin têm
  `noindex`. O `X-Robots-Tag` do `vercel.json` saiu no lançamento (18/12/2026).

## Pendências para vender pelo WhatsApp

Verificado em 18/12/2026 no site publicado e no DNS público.

| # | Pendência | Prioridade | Responsável | Como resolver |
| --- | --- | --- | --- | --- |
| 1 | Domínio sem apontamento: `puraforca.com.br` sem registro `A` e `www` inexistente | P0 | Pura Força | Adicionar os dois domínios na Vercel (*Settings → Domains*) e criar no registro.br os registros que ela indicar (`A` → `76.76.21.21`, `CNAME www` → `cname.vercel-dns.com`) |
| 2 | `EXPO_PUBLIC_SITE_URL` do domínio definitivo | P0 | Pura Força | Definir `https://puraforca.com.br` na Vercel (Production) e fazer Redeploy |
| 3 | Site URL e Redirect URLs do Supabase Auth no endereço antigo | P0 | Pura Força | *Authentication → URL Configuration* com o domínio novo |
| 4 | Estoque fictício (30 unidades; 20 em Nutra Gold e True) | P0 | Pura Força | Informar o estoque real; carga por SQL com autorização |
| 5 | Razão social, CNPJ e endereço vazios no rodapé (Decreto 7.962/2013) | P0 | Pura Força | Preencher `store_settings.legal` |
| 6 | Pedido real de ponta a ponta no domínio | P0 | Pura Força | Comprar, conferir o número do WhatsApp e o pedido no admin |
| 7 | Plano Free do Supabase: pausa após 1 semana sem uso e sem backup diário | P1 | Pura Força | Plano Pro |
| 8 | Recuperação de senha sem SMTP próprio | P1 | Pura Força + dev | SMTP (Resend) e aplicar `supabase/templates/recovery.html` |
| 9 | Preços cheios das marcas sem validação; uso de fotos e textos das marcas | P1 | Pura Força | Aprovar preços e confirmar a autorização como revendedor |
| 10 | Redirecionamento 301 de `www` e de `pura-forca.vercel.app` para o domínio | P1 | Dev | Depois do item 1 (antes disso derrubaria o site); até lá o canonical aponta para o domínio |
| 11 | Páginas de produto pré-renderizadas só no deploy | P2 | Dev | Deploy Hook da Vercel acionado por webhook do Supabase ([SEO.md](SEO.md)) |
| 12 | Google Search Console e envio do `sitemap.xml` | P2 | Pura Força | Depois do domínio |
| 13 | Content-Security-Policy | P2 | Dev | Depois de fixar os domínios externos |
| 14 | Fotos dos produtos no bundle, fora de CDN | P2 | Dev | Storage/CDN e `EXPO_PUBLIC_ASSETS_BASE_URL` |

## Próxima fase: checkout online

Fora do lançamento pelo WhatsApp. Ao retomar, os itens abaixo voltam a bloquear.

| Risco | Severidade | Mitigação |
| --- | --- | --- |
| Checkout sem backend no modo Supabase | P0 | Edge Functions de carrinho, cupom, frete, checkout e webhook do Asaas |
| Pedido de visitante incompatível com o banco | P1 | Decidir: login obrigatório ou cliente convidado no servidor |
| Dimensões e peso estimados | P1 | Medir as embalagens |

### Financeiro

- [ ] Edge Function de checkout recalcula preço, desconto, frete e parcelamento no servidor.
- [ ] Idempotência validada com envio duplicado e concorrência.
- [ ] Asaas sandbox: Pix, boleto e cartão aprovados, recusados e estornados.
- [ ] Webhook do Asaas com verificação de token e reprocessamento idempotente.
- [ ] Comissões e saques de parceiros conferidos contra o ledger.

### Logística

- [ ] Melhor Envio sandbox: cotação, etiqueta e rastreio.
- [ ] Dimensões e peso de todas as variantes cadastrados.
- [ ] Prazos e áreas de entrega validados.

### Fiscal

- [ ] Emissão de nota fiscal definida (ERP/emissor) e integrada ao fluxo de pedidos.

## Checklists permanentes

### Comercial

- [x] Catálogo cadastrado no Supabase (41 produtos de 3 marcas).
- [ ] Preços aprovados e estoque real.
- [x] Textos institucionais publicados (sobre, privacidade, trocas, entrega, termos).
- [ ] Textos institucionais revisados juridicamente.
- [ ] Marcas exibidas com autorização ou como simples revenda, sem afirmar parceria.

### Segurança

- [ ] Achados P0 e P1 de [SECURITY_AUDIT.md](SECURITY_AUDIT.md) resolvidos.
- [ ] Isolamento entre clientes testado com contas reais de teste.
- [x] Nenhuma chave secreta em `EXPO_PUBLIC_*` (validado no build).
- [ ] CSP definida.
- [ ] Backup e PITR do banco confirmados no plano do Supabase.
