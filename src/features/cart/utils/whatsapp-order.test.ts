import { buildCartItem } from '../../../../tests/factories/domain.factories';

import {
  buildWhatsAppOrderMessage,
  buildWhatsAppUrl,
  type WhatsAppOrderDraft,
} from './whatsapp-order';

function buildDraft(overrides: Partial<WhatsAppOrderDraft> = {}): WhatsAppOrderDraft {
  return {
    storeName: 'Pura Força Suplementos',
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
  it('builds the simplified order summary with the payment methods', () => {
    const message = buildWhatsAppOrderMessage(buildDraft());

    expect(message).toBe(
      [
        'Olá! Você está no canal exclusivo da Pura Força Suplementos. Tabela de preço especial para amigos!',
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

  it('omits a coupon that grants no discount', () => {
    const message = buildWhatsAppOrderMessage(buildDraft({ couponCode: 'INVALIDO' }));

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
