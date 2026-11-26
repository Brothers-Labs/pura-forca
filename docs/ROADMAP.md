# Roadmap

## Próximo: backend real (Supabase)

1. ~~Versionar o schema remoto e mapear as tabelas existentes para os modelos.~~ Concluído
   (baseline em `supabase/migrations`, ver [SUPABASE_INTEGRATION.md](SUPABASE_INTEGRATION.md)).
2. Repositórios Supabase para catálogo, Home e configurações: implementados; dependem da migration
   de acesso público ao estoque e do seed estrutural, ambos aguardando autorização.
3. Supabase Auth (cliente, parceiro, admin) e sessões seguras: implementado (login, cadastro,
   recuperação, troca de senha, perfil e endereços); falta homologar e configurar o painel.
4. Edge Functions transacionais: checkout, cotação de frete, cobrança e webhooks do Asaas (sandbox).
5. Storage para imagens de produtos e banners, com upload pelo painel.
6. Portal de parceiros e painel administrativo sobre as tabelas reais, com RLS revisada.

## Loja

- Pré-renderizar produto/categoria com data loaders do Expo Router (SEO do catálogo dinâmico).
- Sincronizar favoritos e carrinho com a conta (`/customers/me/favorites`, `/cart/merge`).
- Avaliações reais de compras verificadas, com moderação.
- Edição das mensagens da barra superior e da ordem dos itens do menu pelo painel.
- Upload de imagens e de tabela nutricional pelo painel.
- Aviso de reposição de estoque.

## Operação

- Integração com Melhor Envio ou Frenet; etiquetas e rastreio.
- Emissão de nota fiscal.
- Relatórios administrativos (vendas, estoque, cupons, comissões).
- Monitoramento (Sentry) e analytics com consentimento (LGPD).

## Mobile

- Builds EAS (Android/iOS), deep links para produto e pedido, notificações de status do pedido.

## Dependências do cliente

- Logo vetorial com fundo transparente.
- Fotografias oficiais de produtos e banners.
- Dados legais (razão social, CNPJ, endereço), canais de atendimento e redes sociais.
- Textos jurídicos (privacidade, termos, trocas, entrega) revisados.
- Condições comerciais definitivas (frete grátis, parcelamento, desconto Pix).
- Comprovação das parcerias com fabricantes antes de exibir selos de procedência.
