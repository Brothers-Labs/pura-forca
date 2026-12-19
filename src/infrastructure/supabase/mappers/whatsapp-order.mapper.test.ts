import { toWhatsAppOrder, type WhatsAppOrderRow } from './whatsapp-order.mapper';

/** Shape returned by private.whatsapp_order_json (to_jsonb of the row plus its items). */
function buildRow(overrides: Partial<WhatsAppOrderRow> = {}): WhatsAppOrderRow {
  return {
    id: '7c0c3b0e-0000-4000-8000-000000000001',
    order_number: 1001,
    channel_id: '50000000-0000-4000-8000-000000000001',
    customer_id: null,
    customer_name: 'Maria Silva',
    customer_email: 'maria@email.com',
    customer_phone: '47999991234',
    customer_cpf: '52998224725',
    coupon_code: 'WHATSAPP-AMIGOS',
    subtotal_cents: 41000,
    discount_cents: 4100,
    estimated_total_cents: 36900,
    status: 'awaiting_contact',
    created_at: '2026-12-16T12:00:00.123456+00:00',
    updated_at: '2026-12-16T12:00:00.123456+00:00',
    whatsapp_order_items: [
      {
        position: 2,
        product_id: 'p2',
        variant_id: null,
        sku: 'CREA-300',
        product_name: 'Creatina',
        variant_name: null,
        unit_price_cents: 9000,
        quantity: 1,
        total_cents: 9000,
      },
      {
        position: 1,
        product_id: 'p1',
        variant_id: 'v2',
        sku: 'WHEY-BAU',
        product_name: 'Whey A',
        variant_name: 'Baunilha',
        unit_price_cents: 16000,
        quantity: 2,
        total_cents: 32000,
      },
    ],
    ...overrides,
  };
}

describe('toWhatsAppOrder', () => {
  it('maps the authoritative server message context', () => {
    expect(
      toWhatsAppOrder(
        buildRow({
          message_context: {
            store_name: 'Pura Força',
            greeting: 'Saudação registrada',
            phone_number: '5547999658995',
          },
        }),
      ).messageContext,
    ).toEqual({
      storeName: 'Pura Força',
      greeting: 'Saudação registrada',
      phoneNumber: '5547999658995',
    });
  });

  it('keeps legacy orders readable without inventing missing message context', () => {
    expect(toWhatsAppOrder(buildRow()).messageContext).toBeNull();
    expect(() =>
      toWhatsAppOrder(
        buildRow({
          message_context: {
            store_name: '',
            greeting: null,
            phone_number: 'invalid',
          },
        }),
      ),
    ).toThrow(expect.objectContaining({ code: 'INVALID_RESPONSE' }));
  });

  it('maps the database row to the domain order, items in position order', () => {
    const order = toWhatsAppOrder(buildRow());

    expect(order).toMatchObject({
      number: 'WA-1001',
      customerId: null,
      customer: { name: 'Maria Silva', phone: '47999991234', cpf: '52998224725' },
      coupon: { code: 'WHATSAPP-AMIGOS', discountInCents: 4100 },
      totals: { subtotalInCents: 41000, discountInCents: 4100, estimatedTotalInCents: 36900 },
      status: 'awaiting_contact',
    });
    expect(order.items.map((item) => item.sku)).toEqual(['WHEY-BAU', 'CREA-300']);
    expect(order.items[0]).toMatchObject({
      variantId: 'v2',
      variantName: 'Baunilha',
      totalInCents: 32000,
    });
  });

  it('has no coupon when none was applied', () => {
    expect(
      toWhatsAppOrder(
        buildRow({ coupon_code: null, discount_cents: 0, estimated_total_cents: 41000 }),
      ).coupon,
    ).toBeNull();
  });

  it('keeps an order placed without CPF', () => {
    expect(toWhatsAppOrder(buildRow({ customer_cpf: null })).customer.cpf).toBeNull();
  });

  it('normalizes an anonymous order without inventing customer details', () => {
    expect(
      toWhatsAppOrder(
        buildRow({
          customer_name: null,
          customer_email: null,
          customer_phone: null,
          customer_cpf: null,
        }),
      ).customer,
    ).toEqual({ name: '', email: '', phone: '', cpf: null });
  });

  it('rejects unexpected payloads instead of trusting them', () => {
    expect(() => toWhatsAppOrder({ id: 'x' })).toThrow(
      expect.objectContaining({ code: 'INVALID_RESPONSE' }),
    );
    expect(() =>
      toWhatsAppOrder(buildRow({ status: 'shipped' as WhatsAppOrderRow['status'] })),
    ).toThrow(expect.objectContaining({ code: 'INVALID_RESPONSE' }));
  });
});
