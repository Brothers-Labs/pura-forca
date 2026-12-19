import { AppError, type AppErrorCode } from '@/core/errors/app-error';
import type { WhatsAppOrder, WhatsAppOrderRequest } from '../models/whatsapp-order.schema';

import { createWhatsAppOrderSender } from './whatsapp-order-sender';

const request: Omit<WhatsAppOrderRequest, 'idempotencyKey'> = {
  customer: { name: '', email: '', phone: '', cpf: null },
  channelId: 'channel-requested',
  items: [{ productId: 'product-requested', variantId: null, quantity: 1 }],
  couponCode: 'OLD',
};

function serverOrder(): WhatsAppOrder {
  return {
    id: 'server-order',
    number: 'WA-4321',
    channelId: 'server-channel',
    customerId: null,
    messageContext: {
      storeName: 'Loja do servidor',
      greeting: 'Saudação do servidor',
      phoneNumber: '5547999658995',
    },
    customer: { name: 'Cliente no servidor', email: '', phone: '', cpf: null },
    items: [
      {
        productId: 'server-product',
        variantId: null,
        sku: 'SERVER',
        name: 'Produto do servidor',
        variantName: 'Servidor',
        unitPriceInCents: 10000,
        quantity: 2,
        totalInCents: 20000,
      },
    ],
    coupon: { code: 'SERVER10', discountInCents: 2000 },
    totals: { subtotalInCents: 20000, discountInCents: 2000, estimatedTotalInCents: 18000 },
    status: 'awaiting_contact',
    createdAt: '2026-12-18T12:00:00.000Z',
    updatedAt: '2026-12-18T12:00:00.000Z',
  };
}

function harness() {
  const create = jest
    .fn<Promise<WhatsAppOrder>, [WhatsAppOrderRequest]>()
    .mockResolvedValue(serverOrder());
  const openUrl = jest.fn().mockResolvedValue(undefined);
  const generateId = jest.fn().mockReturnValue('idempotency-server-request');
  const sender = createWhatsAppOrderSender({ create, openUrl, generateId });
  return { sender, create, openUrl, generateId };
}

describe('WhatsApp order sender', () => {
  it.each<AppErrorCode>([
    'INSUFFICIENT_STOCK',
    'COUPON_INVALID',
    'PRODUCT_UNAVAILABLE',
    'VALIDATION_FAILED',
    'NETWORK_UNAVAILABLE',
  ])('does not open WhatsApp when registration rejects %s', async (code) => {
    const h = harness();
    h.create.mockRejectedValueOnce(new AppError(code));
    await expect(h.sender.send(request)).rejects.toMatchObject({ code });
    expect(h.openUrl).not.toHaveBeenCalled();
  });

  it('uses only the registered order and fresh API context in the outgoing message', async () => {
    const h = harness();
    await expect(h.sender.send(request)).resolves.toEqual(serverOrder());
    const url = new URL(h.openUrl.mock.calls[0]?.[0] as string);
    expect(url.pathname).toBe('/5547999658995');
    const message = url.searchParams.get('text') ?? '';
    expect(message).toContain('Saudação do servidor');
    expect(message).toContain('*Pedido:* WA-4321');
    expect(message).toContain('Cliente no servidor');
    expect(message).toContain('Produto do servidor (Servidor)');
    expect(message).toContain('2 x R$ 100,00 = R$ 200,00');
    expect(message).toContain('*Cupom SERVER10:* - R$ 20,00');
    expect(message).toContain('*Total estimado (sem frete):* R$ 180,00');
    expect(message).not.toContain('OLD');
  });

  it('formats explicit backend line totals and estimated total without recalculating adjustments', async () => {
    const h = harness();
    const order = serverOrder();
    h.create.mockResolvedValueOnce({
      ...order,
      items: order.items.map((item) => ({ ...item, totalInCents: 23456 })),
      totals: { subtotalInCents: 23456, discountInCents: 3456, estimatedTotalInCents: 19999 },
      coupon: { code: 'SERVER-ADJUSTMENT', discountInCents: 3456 },
    });
    await h.sender.send(request);
    const message = new URL(h.openUrl.mock.calls[0]?.[0] as string).searchParams.get('text') ?? '';
    expect(message).toContain('2 x R$ 100,00 = R$ 234,56');
    expect(message).toContain('*Total estimado (sem frete):* R$ 199,99');
  });

  it('submits the selected coupon for backend validation and blocks a rejected coupon', async () => {
    const h = harness();
    h.create.mockRejectedValueOnce(
      new AppError('COUPON_INVALID', 'Este cupom não está mais disponível.'),
    );
    await expect(
      h.sender.send({ ...request, couponCode: 'CUPOM-SELECIONADO' }),
    ).rejects.toMatchObject({ code: 'COUPON_INVALID' });
    expect(h.create).toHaveBeenCalledWith(
      expect.objectContaining({ couponCode: 'CUPOM-SELECIONADO' }),
    );
    expect(h.openUrl).not.toHaveBeenCalled();
  });

  it('keeps the same idempotency key when retrying a failed registration', async () => {
    const h = harness();
    h.create.mockRejectedValueOnce(new AppError('NETWORK_UNAVAILABLE'));
    await expect(h.sender.send(request)).rejects.toMatchObject({ code: 'NETWORK_UNAVAILABLE' });
    await h.sender.send(request);
    expect(h.create.mock.calls.map(([body]) => body.idempotencyKey)).toEqual([
      'idempotency-server-request',
      'idempotency-server-request',
    ]);
    expect(h.generateId).toHaveBeenCalledTimes(1);
    expect(h.openUrl).toHaveBeenCalledTimes(1);
  });

  it('asks the backend for the registered snapshot again on resend with the same key', async () => {
    const h = harness();
    await h.sender.send(request);
    await h.sender.send(request);
    expect(h.create).toHaveBeenCalledTimes(2);
    expect(h.create.mock.calls[0]?.[0].idempotencyKey).toBe(
      h.create.mock.calls[1]?.[0].idempotencyKey,
    );
    expect(h.openUrl).toHaveBeenCalledTimes(2);
  });

  it('does not open a chat when the backend message context is unavailable', async () => {
    const h = harness();
    h.create.mockResolvedValueOnce({ ...serverOrder(), messageContext: null });
    await expect(h.sender.send(request)).rejects.toMatchObject({ code: 'INVALID_RESPONSE' });
    expect(h.openUrl).not.toHaveBeenCalled();
    await h.sender.send(request);
    expect(h.create).toHaveBeenCalledTimes(2);
    expect(h.openUrl).toHaveBeenCalledTimes(1);
  });

  it('does not duplicate registration or chat opening for concurrent clicks', async () => {
    const h = harness();
    await Promise.all([h.sender.send(request), h.sender.send(request)]);
    expect(h.create).toHaveBeenCalledTimes(1);
    expect(h.openUrl).toHaveBeenCalledTimes(1);
  });

  it('keeps the order key when WhatsApp opening fails and allows retry', async () => {
    const h = harness();
    h.openUrl.mockRejectedValueOnce(new Error('browser blocked opening'));
    await expect(h.sender.send(request)).rejects.toMatchObject({
      code: 'UNKNOWN',
      message: 'Não foi possível abrir o WhatsApp. Tente novamente.',
    });
    await h.sender.send(request);
    expect(h.create.mock.calls[0]?.[0].idempotencyKey).toBe(
      h.create.mock.calls[1]?.[0].idempotencyKey,
    );
    expect(h.openUrl).toHaveBeenCalledTimes(2);
  });

  it('generates a new order key only when the requested details change', async () => {
    const h = harness();
    h.generateId.mockReturnValueOnce('key-first-request').mockReturnValueOnce('key-second-request');
    await h.sender.send(request);
    await h.sender.send({ ...request, items: [{ ...request.items[0]!, quantity: 2 }] });
    expect(h.create.mock.calls.map(([body]) => body.idempotencyKey)).toEqual([
      'key-first-request',
      'key-second-request',
    ]);
  });
});
