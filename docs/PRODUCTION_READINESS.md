# Prontidão para produção

A loja **não está pronta para vender**. Pode ser publicada como **demonstração** (Mock Mode, checkout
simulado, sem indexação). Este documento lista o que falta e os checklists de homologação.

## Situação por ambiente

| Ambiente | Configuração | Situação |
| --- | --- | --- |
| Demonstração (Vercel preview) | `EXPO_PUBLIC_APP_ENV=staging`, `EXPO_PUBLIC_DATA_SOURCE=mock` | Pronto para publicar após aprovação |
| Homologação Supabase | `EXPO_PUBLIC_DATA_SOURCE=supabase` | Bloqueado: migration, catálogo e configuração do Auth |
| Produção | `EXPO_PUBLIC_APP_ENV=production` | Bloqueado: checkout no servidor, pagamentos, frete e homologações abaixo |

Proteções já ativas:

- O build recusa `mock` em `production`.
- A demonstração exibe o aviso de dados fictícios no rodapé e no checkout.
- `vercel.json` envia `X-Robots-Tag: noindex, nofollow`, que deve ser removido só no lançamento.

## Riscos para produção

| Risco | Severidade | Mitigação |
| --- | --- | --- |
| Checkout sem backend no modo Supabase | P0 | Edge Functions de carrinho, cupom, frete, checkout e webhook do Asaas |
| Listagem de produtos falha para visitantes | P0 | Aplicar a migration `20261126010000` |
| Catálogo vazio no Supabase | P0 | Importar o catálogo (Essential Nutrition, Nutra Gold e True) do Mock Mode (`src/mocks/data`) com autorização |
| Pedido de visitante incompatível com o banco | P1 | Decidir: login obrigatório ou cliente convidado no servidor |
| Fotos dos produtos só no bundle do app | P1 | Publicar `assets/products` no Storage/CDN e configurar `EXPO_PUBLIC_ASSETS_BASE_URL` |
| Preços, estoque e dimensões do catálogo não validados | P1 | Pura Força aprovar preços, informar estoque e medir as embalagens |
| Uso de fotos e textos da Essential Nutrition, Nutra Gold e True | P1 | Confirmar a autorização de uso do material das marcas como revendedor |
| CI do GitHub sem minutos | P2 | Cota mensal; validar localmente com `npm run check` e `npm run test:e2e` |
| Sem CSP | P2 | Definir após fixar os domínios externos |

## Checklists de homologação

### Comercial

- [ ] Catálogo real cadastrado (produtos, variantes, fotos, descrições, categorias, marcas).
- [ ] Preços, promoções e regras de frete grátis aprovados pelo cliente.
- [ ] Textos institucionais (sobre, privacidade, trocas, termos) revisados juridicamente.
- [ ] Marcas exibidas com autorização ou como simples revenda, sem afirmar parceria.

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
- [ ] CNPJ, razão social e endereço reais no rodapé (`store_settings.legal`).

### Segurança

- [ ] Achados P0 e P1 de [SECURITY_AUDIT.md](SECURITY_AUDIT.md) resolvidos.
- [ ] Isolamento entre clientes e entre parceiros testado com contas reais de teste.
- [ ] Segredos (Asaas, Melhor Envio, Resend, service role) só nos secrets das Edge Functions.
- [ ] CSP definida e `X-Robots-Tag` removido no lançamento.
- [ ] Backup e PITR do banco confirmados no plano do Supabase.
