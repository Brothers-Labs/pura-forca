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
    postalCode: null,
    ...overrides,
  };
}

describe('buildWhatsAppOrderMessage', () => {
  it('lists every item with quantity, unit price, line total and SKU', () => {
    const message = buildWhatsAppOrderMessage(buildDraft());

    expect(message).toContain('Pura Força Suplementos');
    expect(message).toContain(
      '1. Whey Isolado (Chocolate)\n   2 x R$ 149,90 = R$ 299,80\n   Código: PF-WHEY-CHOC',
    );
    expect(message).toContain('2. Creatina\n   1 x R$ 89,90 = R$ 89,90\n   Código: PF-CREA');
    expect(message).toContain('*Subtotal:* R$ 389,70');
    expect(message).toContain('*Total estimado (sem frete):* R$ 389,70');
  });

  it('asks the customer to fill in the delivery address', () => {
    const message = buildWhatsAppOrderMessage(buildDraft());

    expect(message).toContain('*Endereço de entrega* (por favor, complete antes de enviar)');
    expect(message).toContain('Rua e número: ');
    expect(message).toContain('CEP: ');
  });

  it('pre-fills the postal code typed in the shipping calculator', () => {
    const message = buildWhatsAppOrderMessage(buildDraft({ postalCode: '89201000' }));

    expect(message).toContain('CEP: 89201-000');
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
