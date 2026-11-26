# Integração com backend

## Trocar Mock Mode por API Mode

1. Implementar no backend os contratos de [API_CONTRACTS.md](API_CONTRACTS.md) / [openapi.yaml](openapi.yaml).
2. Configurar o ambiente:

```bash
EXPO_PUBLIC_DATA_SOURCE=api
EXPO_PUBLIC_API_URL=https://api.puraforca.com.br/api/v1
EXPO_PUBLIC_PAYMENT_PROVIDER=asaas
EXPO_PUBLIC_SHIPPING_PROVIDER=melhor-envio
```

3. Nenhuma tela, hook ou service muda: `createDependencies` (`src/core/providers/dependencies.ts`)
   passa a instanciar os repositórios `Http*` em vez dos `Mock*`.
4. Em API Mode não existe fallback para JSON: indisponibilidade aparece como estado de erro com retry.

## Adicionar uma nova fonte de dados (ex.: Supabase)

Cada repositório é uma interface em `src/features/<feature>/repositories`. Para uma nova fonte:

1. Criar `src/infrastructure/repositories/<fonte>/<feature>.repository.ts` implementando a interface.
2. Criar mappers banco → domínio que validem o resultado com o schema Zod da feature.
3. Registrar a fonte em `env.ts` (`dataSource`) e em `createDependencies`.
4. Reutilizar os testes de integração de `tests/integration` contra a nova implementação.

## Sessão

- Web: cookies HttpOnly emitidos pelo backend; o `HttpClient` envia `credentials: 'include'`.
- Nativo: `accessToken` retornado no login é guardado no SecureStore e enviado como `Bearer`.
- Ao autenticar, o carrinho é associado ao cliente (`ownerCustomerId`); o backend deve expor
  `POST /cart/merge` para unificar carrinho de visitante e carrinho da conta.

## Responsabilidades do backend

- Reprecificação e validação de cupom, frete e estoque em `POST /checkout/confirm`.
- Criação de cobranças e processamento de webhooks de pagamento (ver [PAYMENT_INTEGRATION.md](PAYMENT_INTEGRATION.md)).
- Cotação de frete com dimensões do catálogo (ver [SHIPPING_INTEGRATION.md](SHIPPING_INTEGRATION.md)).
- Aprovação de comissões somente após pagamento confirmado; ledger de parceiros.
- RBAC, auditoria, rate limiting e idempotência (ver [SECURITY.md](SECURITY.md)).
- Sitemap dinâmico a partir do catálogo real.

## Modelo de dados

Ver [DATA_MODELS.md](DATA_MODELS.md) para o modelo relacional sugerido (PostgreSQL/Supabase).
