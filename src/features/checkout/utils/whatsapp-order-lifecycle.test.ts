import type { WhatsAppOrderStatus } from '../models/whatsapp-order.schema';
import {
  canChangeWhatsAppOrderStatus,
  getNextWhatsAppOrderStatuses,
  isWhatsAppOrderStale,
  summarizeWhatsAppOrders,
} from './whatsapp-order-lifecycle';

const now = new Date('2026-12-16T12:00:00.000Z');

function order(status: WhatsAppOrderStatus, estimatedTotalInCents = 10000) {
  return {
    status,
    totals: { subtotalInCents: estimatedTotalInCents, discountInCents: 0, estimatedTotalInCents },
  };
}

describe('WhatsApp order lifecycle', () => {
  it('lets an open order move forward and keeps a converted order final', () => {
    expect(getNextWhatsAppOrderStatuses('awaiting_contact')).toEqual([
      'in_negotiation',
      'converted',
      'lost',
    ]);
    expect(canChangeWhatsAppOrderStatus('in_negotiation', 'converted')).toBe(true);
    expect(canChangeWhatsAppOrderStatus('in_negotiation', 'awaiting_contact')).toBe(false);
    expect(getNextWhatsAppOrderStatuses('converted')).toEqual([]);
  });

  it('reopens lost and expired orders into negotiation only', () => {
    expect(getNextWhatsAppOrderStatuses('lost')).toEqual(['in_negotiation']);
    expect(getNextWhatsAppOrderStatuses('expired')).toEqual(['in_negotiation']);
    expect(canChangeWhatsAppOrderStatus('expired', 'converted')).toBe(false);
  });

  it('expires open orders idle for seven days or more', () => {
    expect(
      isWhatsAppOrderStale(
        { status: 'awaiting_contact', updatedAt: '2026-12-09T12:00:00.000Z' },
        now,
      ),
    ).toBe(true);
    expect(
      isWhatsAppOrderStale(
        { status: 'in_negotiation', updatedAt: '2026-12-09T12:00:01.000Z' },
        now,
      ),
    ).toBe(false);
  });

  it('never expires closed orders', () => {
    expect(
      isWhatsAppOrderStale({ status: 'lost', updatedAt: '2026-01-01T00:00:00.000Z' }, now),
    ).toBe(false);
    expect(
      isWhatsAppOrderStale({ status: 'converted', updatedAt: '2026-01-01T00:00:00.000Z' }, now),
    ).toBe(false);
  });

  it('summarizes conversion over closed orders and revenue of converted ones', () => {
    const summary = summarizeWhatsAppOrders([
      order('converted', 15000),
      order('converted', 5000),
      order('lost'),
      order('expired'),
      order('awaiting_contact'),
    ]);

    expect(summary).toEqual({
      ordersCount: 5,
      openCount: 1,
      convertedCount: 2,
      conversionRatePercentage: 50,
      convertedRevenueInCents: 20000,
      averageTicketInCents: 10000,
    });
  });

  it('has no conversion rate while every order is still open', () => {
    expect(summarizeWhatsAppOrders([order('in_negotiation')]).conversionRatePercentage).toBeNull();
    expect(summarizeWhatsAppOrders([]).conversionRatePercentage).toBeNull();
    expect(summarizeWhatsAppOrders([order('in_negotiation')]).averageTicketInCents).toBeNull();
  });
});
