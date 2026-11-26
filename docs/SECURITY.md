# Segurança

## Princípios

- O backend é a fonte de verdade de preços, descontos, frete, estoque, pagamentos e comissões.
- Nenhum segredo no frontend: `EXPO_PUBLIC_*` é público por definição.
- Privacidade por padrão (LGPD): coletar o mínimo, mascarar dados pessoais e não expor dados de
  compradores a parceiros.

## Controles implementados no frontend

| Área | Controle |
| --- | --- |
| Configuração | `env.ts` valida variáveis com Zod e falha cedo; não há chaves privadas |
| Entrada | Services validam toda entrada com Zod (`parseOrThrow`); formulários usam os mesmos schemas |
| Respostas | HTTP client valida cada resposta com Zod; contrato divergente gera `INVALID_RESPONSE` |
| Erros | `AppError` com mensagens seguras; `details` nunca carrega segredos |
| Sessão | Nativo: SecureStore. Web: API Mode deve usar cookie HttpOnly/Secure/SameSite; o mock usa sessionStorage |
| Rotas | `RequireAuth` com papéis (`customer`, `partner`, `admin`) — apenas UX; autorização real é no servidor |
| Redirects | `sanitizeRedirect` e `resolveBannerHref` aceitam só caminhos internos (sem open redirect) |
| JSON-LD | Serialização com escape de `<` |
| Pagamento | Cartão tokenizado antes do envio; CVV/PAN nunca persistidos nem enviados; dados brutos descartados após a confirmação |
| Checkout | Chave de idempotência + deduplicação de submissões concorrentes; botão bloqueado durante o processamento |
| Cupons/indicação | Parâmetros de URL validados por regex antes de uso |
| Parceiros | Não alteram percentuais nem saldo; resgates limitados ao saldo do ledger; sem dados pessoais de compradores |
| Logs | Sem dados pessoais; só `console.warn/error` permitidos pelo lint |

## Emulação no Mock Mode

Os repositórios mock aplicam autorização por papel e por recurso (`mock-session.ts`): pedidos só para o
dono ou admin; rastreio público exige número + e-mail; admin só para `role=admin`. **Isso não é
segurança real**: dados mock ficam no navegador do usuário.

## Contratos preparados para o backend

- **RBAC**: papéis `customer`, `partner`, `admin` no token/sessão; endpoints `/admin/*` exigem `admin`.
- **Autorização por recurso**: `orders.customer_id = auth.uid()`; parceiros veem só seus dados.
- **Rate limiting**: login, recuperação de senha, cupom, frete e checkout.
- **Idempotência**: `Idempotency-Key` em `/checkout/confirm` e `/payments`; `payment_events.event_id` único.
- **Webhooks**: verificação de assinatura/token do gateway, reprocessamento idempotente.
- **Estoque transacional**: reserva com bloqueio de linha na confirmação; liberação em cancelamento.
- **Auditoria**: `audit_logs` para alterações administrativas e mudanças de status.
- **Senhas**: hash no servidor (Argon2id/bcrypt). O digest FNV do mock é apenas demonstrativo.

## Checklist antes de produção

- [ ] Políticas RLS revisadas para todas as tabelas expostas.
- [ ] Cookies HttpOnly + CSRF (SameSite=Lax/Strict) no domínio da API.
- [ ] CSP, HSTS e cabeçalhos de segurança no host web.
- [ ] Segredos apenas em variáveis do servidor/Edge Functions.
- [ ] Varredura de segredos no CI (o hook local depende do `rg`, ausente nesta máquina).
