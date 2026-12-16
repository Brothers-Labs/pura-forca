# Status de implementação

Atualizado em 16/12/2026. Mostra o que é real, o que é mockado e o que falta, por módulo e por fonte
de dados (`EXPO_PUBLIC_DATA_SOURCE`).

## Legenda

- **Real e testado**: funciona contra o serviço real e tem teste automatizado ou verificação ao vivo.
- **Aguardando homologação**: implementado contra o serviço real, mas não validado ponta a ponta.
- **Mockado**: funciona só no Mock Mode.
- **Contrato REST**: existe só a interface/cliente HTTP; depende de um backend que não existe.
- **Não implementado** e **bloqueado por credenciais**: autoexplicativos.

## Módulos

| Módulo | Mock Mode | Modo Supabase | Conclusão estimada* |
| --- | --- | --- | --- |
| Vitrine (Home, catálogo, busca, produto) | Completo | Real e testado: migration aplicada e catálogo importado (41 produtos, estoque fictício a corrigir) | 90% |
| Conteúdo e configurações | Completo | Real e testado (leitura) | 85% |
| Autenticação (login, cadastro, recuperação, troca de senha) | Completo | Aguardando homologação; requer configuração do painel do Auth | 80% |
| Perfil e endereços | Completo | Aguardando homologação; CPF não persiste | 75% |
| Carrinho | Completo (local) | Local; sem sincronização com `carts` | 50% |
| Cupons | Completo | Contrato REST | 30% |
| Frete | Completo | Contrato REST | 25% |
| Checkout e pedidos | Completo | Contrato REST; sem Edge Function | 30% |
| Pagamentos (Asaas) | Simulado | Contrato REST; bloqueado por credenciais sandbox | 15% |
| Portal de parceiros | Completo | Contrato REST | 30% |
| Painel administrativo | Completo | Contrato REST; sem upload no Storage | 30% |
| Compra pelo WhatsApp | Completo | Registro, listagem e ciclo de vida dos pedidos implementados no banco (`create_whatsapp_order`, `update_whatsapp_order_status`, `expire_stale_whatsapp_orders`) e no app (`SupabaseWhatsAppOrderRepository`, `SupabaseAdminRepository`); migrations e seeds aplicados em produção em 16/12/2026 e testados ponta a ponta no banco real; cadastro de clientes pelos pedidos, Clientes e Dashboard no admin e "Meus pedidos" na migration `20261217000000`, aplicada em produção em 16/12/2026; edição dos números via contrato REST (oculta no modo Supabase) | 90% |
| Banco (schema, RLS, baseline) | n/a | Baseline versionado e auditado | 90% |
| Deploy web (Vercel) | `vercel.json` pronto; integração Git ativa | Aguarda merge em `main` | 70% |

\* Estimativa de engenharia sobre o escopo de `docs/subase-prompt.md`, considerando o modo Supabase
como destino final. O Mock Mode está completo e testado ponta a ponta.

## Integrações

| Integração | Classificação | Detalhe |
| --- | --- | --- |
| Supabase Database | Real e testado (leitura) | Vitrine e conteúdo lidos ao vivo; escrita só em perfil e endereços |
| Supabase Auth | Aguardando homologação | Implementado; Site URL, Redirect URLs e template de e-mail pendentes no painel |
| Supabase Storage | Parcialmente implementado | 5 buckets e políticas no banco; o app só lê URLs públicas, sem upload pelo admin |
| Supabase Edge Functions | Não implementado | Nenhuma função criada (`supabase/functions` inexistente) |
| Asaas | Bloqueado por credenciais | `asaas-payment.provider.ts` delega ao backend; não há backend nem chave sandbox |
| Melhor Envio | Bloqueado por credenciais | `melhor-envio.provider.ts` delega ao backend; não há backend nem token |
| Resend | Não implementado | Nenhum código; e-mails do Auth usam o SMTP padrão do Supabase |
| ViaCEP | Mockado | Mock resolve CEPs dos seeds; o adapter HTTP espera um proxy no backend |
| Vercel | Parcialmente implementado | `vercel.json` com rewrites e cabeçalhos; nenhum deploy feito |

## Repositórios por fonte

| Fonte | Arquivos | Domínios |
| --- | --- | --- |
| Mock | `src/infrastructure/repositories/mock/*` (16 arquivos) | Todos |
| HTTP (REST) | `src/infrastructure/repositories/http/*` (4 arquivos) | Todos |
| Supabase | `supabase-catalog`, `supabase-content`, `supabase-account`, `supabase-whatsapp-order` | Home, loja, catálogo, produtos, autenticação, clientes, pedidos WhatsApp, dashboard e clientes do admin |

No modo `supabase`, os demais domínios usam os repositórios HTTP (`src/core/providers/dependencies.ts`).
Sem `EXPO_PUBLIC_API_URL` válido eles falham com erro explícito: **não há fallback silencioso para mock**.
Para que o visitante não chegue a essas falhas, `src/core/config/backend-capabilities.ts` declara o que
o modo `supabase` atende (vitrine, conta, pedidos WhatsApp e clientes): checkout online, cupons, frete,
CEP, aviso de estoque, detalhe e rastreio de pedidos online, parceiros e as páginas do admin além de
Dashboard, Pedidos WhatsApp e Clientes ficam ocultos ou indisponíveis. Ao publicar um domínio no Supabase, ligar a capacidade correspondente.

## Tabelas usadas pelo app hoje

`products`, `product_variants`, `product_images`, `inventory`, `categories`, `brands`, `manufacturers`,
`reviews`, `store_settings`, `home_sections`, `banners`, `institutional_pages`,
`newsletter_subscriptions`, `profiles`, `user_roles`, `partner_members`, `addresses`.
São 17 de 49; as demais serão usadas pelas Edge Functions e pelo admin. A leitura de
`whatsapp_channels` já está implementada, mas a tabela só existe depois de aplicar a migration
`20261130000000_whatsapp_order_channels.sql`. Os pedidos WhatsApp (`whatsapp_orders`,
`whatsapp_order_items`) dependem de `20261216000000_whatsapp_orders.sql`; `customer_contacts`,
a leitura dos próprios pedidos e `list_customer_accounts`, de `20261217000000_customer_contacts.sql`.
