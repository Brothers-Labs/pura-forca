import { buildCartItem } from '../../../../tests/factories/domain.factories';

import {
  buildWhatsAppOrderMessage,
  buildWhatsAppUrl,
  type WhatsAppOrderDraft,
} from './whatsapp-order';

function buildDraft(overrides: Partial<WhatsAppOrderDraft> = {}): WhatsAppOrderDraft {
  return {
    storeName: 'Pura Força Suplementos',
    greeting: 'Olá! Você está no canal exclusivo da Pura Força Suplementos.',
    paymentMethods: ['Pix', 'Pix parcelado (até 3x)', 'Link de pagamento'],
    orderNumber: 'WA-1001',
    customer: {
      name: 'Maria da Silva',
      email: 'maria@example.com',
      phone: '47999658995',
      cpf: '52998224725',
    },
    items: [
      buildCartItem({
        name: 'Whey Isolado',
        variantName: 'Chocolate',
        sku: 'PF-WHEY-CHOC',
        unitPriceInCents: 14990,
        quantity: 2,
      }),
      buildCartItem({ name: 'Creatina', sku: 'PF-CREA', unitPriceInCents: 8990, quantity: 1 }),
    ],
    totals: { subtotalInCents: 38970, discountInCents: 0 },
    couponCode: null,
    ...overrides,
  };
}

describe('buildWhatsAppOrderMessage', () => {
  it('builds the order summary with the customer data, items and payment methods', () => {
    const message = buildWhatsAppOrderMessage(buildDraft());

    expect(message).toBe(
      [
        'Olá! Você está no canal exclusivo da Pura Força Suplementos.',
        '',
        '*Pedido:* WA-1001',
        '',
        '*Dados do cliente*',
        'Nome: Maria da Silva',
        'E-mail: maria@example.com',
        'Telefone: (47) 99965-8995',
        'CPF: 529.982.247-25',
        '',
        '*Itens do pedido*',
        '',
        '1. Whey Isolado (Chocolate)',
        '   2 x R$ 149,90 = R$ 299,80',
        '',
        '2. Creatina',
        '   1 x R$ 89,90 = R$ 89,90',
        '',
        '*Subtotal:* R$ 389,70',
        '*Total estimado (sem frete):* R$ 389,70',
        '',
        'Forma de pagamento:',
        '1. Pix',
        '2. Pix parcelado (até 3x)',
        '3. Link de pagamento',
      ].join('\n'),
    );
  });

  it('falls back to a neutral greeting when the admin did not configure one', () => {
    const message = buildWhatsAppOrderMessage(buildDraft({ greeting: null }));

    expect(message.startsWith('Olá! Segue meu pedido na Pura Força Suplementos.')).toBe(true);
  });

  it('omits the order number when the order could not be registered', () => {
    const message = buildWhatsAppOrderMessage(buildDraft({ orderNumber: null }));

    expect(message).not.toContain('*Pedido:*');
    expect(message).toContain('*Dados do cliente*');
  });

  it('omits the payment section when no payment method is configured', () => {
    const message = buildWhatsAppOrderMessage(buildDraft({ paymentMethods: [] }));

    expect(message).not.toContain('Forma de pagamento');
    expect(message.endsWith('*Total estimado (sem frete):* R$ 389,70')).toBe(true);
  });

  it('omits the CPF line when the customer did not inform one', () => {
    const draft = buildDraft();
    const message = buildWhatsAppOrderMessage({
      ...draft,
      customer: { ...draft.customer, cpf: null },
    });

    expect(message).not.toContain('CPF');
    expect(message).toContain('Telefone: (47) 99965-8995');
  });

  it('leaves out the SKU and the delivery address', () => {
    const message = buildWhatsAppOrderMessage(buildDraft());

    expect(message).not.toContain('PF-WHEY-CHOC');
    expect(message).not.toContain('Endereço de entrega');
  });

  it('deducts a validated coupon from the estimated total', () => {
    const message = buildWhatsAppOrderMessage(
      buildDraft({
        couponCode: 'BEMVINDO',
        totals: { subtotalInCents: 38970, discountInCents: 3897 },
      }),
    );

    expect(message).toContain('*Cupom BEMVINDO:* - R$ 38,97');
    expect(message).toContain('*Total estimado (sem frete):* R$ 350,73');
  });

  it('keeps a validated coupon that grants no item discount, such as free shipping', () => {
    const message = buildWhatsAppOrderMessage(buildDraft({ couponCode: 'FRETEGRATIS' }));

    expect(message).toContain('*Cupom FRETEGRATIS:* aplicado');
    expect(message).toContain('*Total estimado (sem frete):* R$ 389,70');
  });

  it('omits the coupon line when no coupon was validated', () => {
    const message = buildWhatsAppOrderMessage(buildDraft());

    expect(message).not.toContain('Cupom');
  });

  it('rejects an empty cart', () => {
    expect(() => buildWhatsAppOrderMessage(buildDraft({ items: [] }))).toThrow(
      'A WhatsApp order message needs at least one cart item.',
    );
  });
});

describe('buildWhatsAppUrl', () => {
  it('builds a wa.me link with the digits and the encoded message', () => {
    const url = buildWhatsAppUrl('+55 (47) 99965-8995', 'Olá! Pedido #1 & entrega');

    expect(url).toBe('https://wa.me/5547999658995?text=Ol%C3%A1!%20Pedido%20%231%20%26%20entrega');
  });

  it('keeps line breaks of the message encoded', () => {
    expect(buildWhatsAppUrl('5547999658995', 'a\nb')).toBe(
      'https://wa.me/5547999658995?text=a%0Ab',
    );
  });

  it('rejects a number without digits', () => {
    expect(() => buildWhatsAppUrl('---', 'Olá')).toThrow('A WhatsApp link needs a phone number.');
  });
});
