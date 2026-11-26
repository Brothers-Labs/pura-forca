# Integração de pagamentos

## Arquitetura

```
features/payments/
├── models/payment.schema.ts          PaymentMethod, Payment, PaymentStatus, CreatePaymentRequest
├── repositories/payment-provider.ts  contrato PaymentProvider
├── services/payment.service.ts       listagem de métodos e consulta de status
└── hooks/use-payment-methods.ts
infrastructure/payments/
├── payment-provider.factory.ts       escolhe o provider por EXPO_PUBLIC_PAYMENT_PROVIDER
├── card-tokenizer.ts                 contrato de tokenização (mock e "indisponível")
└── providers/
    ├── mock-payment.provider.ts      Pix/boleto demonstrativos, cenários de cartão
    ├── backend-payment.provider.ts   implementação única que fala com o backend Pura Força
    ├── asaas-payment.provider.ts     createAsaasPaymentProvider → BackendPaymentProvider('asaas')
    ├── mercado-pago-payment.provider.ts
    └── pagarme-payment.provider.ts
```

```ts
interface PaymentProvider {
  getAvailableMethods(): Promise<readonly PaymentMethod[]>;
  createPayment(request: CreatePaymentRequest): Promise<PaymentResult>;
  getPaymentStatus(paymentId: string): Promise<PaymentStatusResult>;
}
```

O domínio não conhece o Asaas. Os providers alternativos reutilizam `BackendPaymentProvider`, sem
duplicação: o nome do provider é só uma indicação de roteamento para o backend.

## Mock Payment Provider

| Cenário | Como simular | Resultado |
| --- | --- | --- |
| Pix | Escolher Pix | Pedido "Aguardando pagamento" com código `DEMONSTRACAO-PURA-FORCA-SEM-VALOR-NAO-PAGUE` |
| Boleto | Escolher boleto | Linha digitável "DEMONSTRAÇÃO - BOLETO SEM VALOR" |
| Cartão aprovado | Cartão `4111 1111 1111 1111`, qualquer titular | Pedido "Pagamento aprovado" |
| Cartão recusado | Titular `RECUSADO` | Erro `PAYMENT_DECLINED`, nenhum pedido criado |
| Pagamento pendente | Titular `PENDENTE` | Pedido aguardando pagamento |
| Cancelado | Titular `CANCELADO` | Erro `PAYMENT_FAILED` |
| Falha do gateway | Titular `ERRO` | Erro `PAYMENT_FAILED` |
| Confirmação assíncrona | Botão "Simular confirmação" no detalhe do pedido | Simula o webhook |

Nenhum QR Code ou boleto utilizável é gerado.

## Integração com Asaas (produção)

O app **nunca** chama `api.asaas.com`. A chave Asaas fica apenas no backend (Edge Function/servidor).

```
App ──POST /checkout/confirm──► Backend Pura Força ──► Asaas (cria cliente + cobrança)
                                     ▲                     │
                                     └──── webhook ◄───────┘  (PAYMENT_CONFIRMED, PAYMENT_RECEIVED, REFUNDED…)
Backend ─► atualiza order/payment ─► App consulta GET /orders/:id ou GET /payments/:id
```

Responsabilidades do backend:

1. Reprecificar o carrinho e validar cupom, estoque e frete.
2. Criar ou localizar o cliente no Asaas (`customers`) com CPF e e-mail.
3. Criar a cobrança (`payments`) com `externalReference = order.id` e chave de idempotência.
4. Pix: devolver `copyPasteCode` e validade; boleto: linha digitável e vencimento; cartão: usar
   **tokenização do Asaas** (`creditCardToken`) ou checkout hospedado — nunca receber PAN/CVV no backend
   próprio sem certificação PCI.
5. Processar webhooks com verificação do `asaas-access-token`, idempotência por `event.id`
   (tabela `payment_events`) e atualização transacional de `orders`/`payments`.
6. Estornos (`refund`) e cancelamentos, refletindo em `order_status_history` e revertendo comissões.
7. Conciliação diária das transações.

No frontend, ao habilitar o Asaas: `EXPO_PUBLIC_PAYMENT_PROVIDER=asaas` e substituir
`unavailableCardTokenizer` pelo tokenizador do gateway (SDK/hosted fields), em `dependencies.ts`.

> Não habilitar checkout real sem backend, credenciais de sandbox, homologação e testes de webhook.
