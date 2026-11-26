# Integração de fretes

## Contrato

```ts
interface ShippingQuoteRequest {
  postalCode: string;
  items: Array<{ productId: string; variantId?: string; quantity: number }>;
}

interface ShippingProvider {
  readonly name: string;
  quote(request: ShippingQuoteRequest): Promise<ShippingQuote>;
  track(orderId: string): Promise<ShipmentTracking>;
}
```

A requisição carrega **apenas identificadores e quantidades**. Pesos, dimensões e preços são
resolvidos no servidor a partir do catálogo; valores enviados pelo cliente nunca são usados.

## Implementações

| Provider | Arquivo | Situação |
| --- | --- | --- |
| Mock | `infrastructure/shipping/providers/mock-shipping.provider.ts` | Funcional: regras por região (1º dígito do CEP), peso, frete grátis, entrega local |
| Melhor Envio | `melhor-envio.provider.ts` → `BackendShippingProvider('melhor-envio')` | Contrato; depende do backend |
| Frenet | `frenet.provider.ts` → `BackendShippingProvider('frenet')` | Contrato; depende do backend |
| Consulta de CEP | `infrastructure/adapters/address-lookup.adapter.ts` | Mock (CEPs dos seeds) e HTTP (`/addresses/lookup/:cep`) |

Seleção por `EXPO_PUBLIC_SHIPPING_PROVIDER`.

## Regras do Mock Mode (`shipping-options.json`)

- Preço = base + valor por kg (arredondado para cima) + sobretaxa da região.
- Prazo = prazo base + ajuste por região.
- Frete grátis: quando `storeSettings.freeShipping.enabled` e o subtotal (calculado do catálogo) atinge
  `minimumOrderInCents`, a opção elegível mais barata fica gratuita.
- Entrega local / retirada: serviços restritos à região `0` (Grande São Paulo); a retirada está
  desabilitada até haver endereço oficial.
- CEP `00000-000` simula indisponibilidade.

## Integração real (backend)

1. Montar o pacote a partir de `products.dimensions` (peso e medidas), com embalagem configurável.
2. Consultar Melhor Envio (`/api/v2/me/shipment/calculate`) ou Frenet (`/shipping/quote`) com o
   token do servidor; normalizar para `ShippingOption` (centavos, prazo em dias úteis, `expiresAt`).
3. Guardar a cotação com validade e validar no `POST /checkout/confirm` o `shippingOptionId` escolhido.
4. Regras por região, frete grátis e entrega local aplicadas no servidor.
5. Rastreamento: `GET /shipping/tracking/:orderId` normalizando eventos da transportadora.
