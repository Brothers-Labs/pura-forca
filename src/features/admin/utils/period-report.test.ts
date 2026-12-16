import type { WhatsAppOrderStatus } from '@/features/checkout/models/whatsapp-order.schema';
import type { OrderStatus } from '@/features/orders/models/order.schema';

import { comparePeriods, describeTrend, getPeriodRanges, parseReportPeriod } from './period-report';

// 15:30 in São Paulo (UTC-3).
const now = new Date('2026-12-16T18:30:00.000Z');

function order(createdAt: string, status: OrderStatus, totalInCents: number) {
  return { createdAt, status, totals: { totalInCents } } as const;
}

function whatsAppOrder(
  createdAt: string,
  status: WhatsAppOrderStatus,
  estimatedTotalInCents: number,
) {
  const totals = {
    subtotalInCents: estimatedTotalInCents,
    discountInCents: 0,
    estimatedTotalInCents,
  };
  return { createdAt, status, totals } as const;
}

describe('period report', () => {
  it('starts "hoje" at the store midnight and compares with yesterday up to the same time', () => {
    const { current, previous } = getPeriodRanges('hoje', now);
    expect(new Date(current.start).toISOString()).toBe('2026-12-16T03:00:00.000Z');
    expect(new Date(previous.start).toISOString()).toBe('2026-12-15T03:00:00.000Z');
    expect(new Date(previous.end - 1).toISOString()).toBe('2026-12-15T18:30:00.000Z');
  });

  it('compares rolling windows with the window of the same length right before', () => {
    const { current, previous } = getPeriodRanges('7-dias', now);
    expect(current.end - current.start).toBe(7 * 24 * 60 * 60 * 1000);
    expect(previous.end).toBe(current.start);
  });

  it('summarizes revenue, ticket and WhatsApp conversion of each period', () => {
    const orders = [
      order('2026-12-16T12:00:00.000Z', 'payment_approved', 20000),
      order('2026-12-14T12:00:00.000Z', 'delivered', 10000),
      order('2026-12-15T12:00:00.000Z', 'awaiting_payment', 99900),
      order('2026-12-05T12:00:00.000Z', 'shipped', 15000),
      order('2026-12-04T12:00:00.000Z', 'cancelled', 50000),
    ];
    const whatsAppOrders = [
      whatsAppOrder('2026-12-15T12:00:00.000Z', 'converted', 30000),
      whatsAppOrder('2026-12-13T12:00:00.000Z', 'lost', 10000),
      whatsAppOrder('2026-12-16T12:00:00.000Z', 'awaiting_contact', 5000),
      whatsAppOrder('2026-12-06T12:00:00.000Z', 'converted', 8000),
    ];
    const { current, previous } = comparePeriods(orders, whatsAppOrders, '7-dias', now);

    expect(current.ordersCount).toBe(3);
    expect(current.revenueInCents).toBe(30000);
    expect(current.averageTicketInCents).toBe(15000);
    expect(current.whatsApp).toMatchObject({
      ordersCount: 3,
      openCount: 1,
      conversionRatePercentage: 50,
    });
    expect(current.whatsApp.convertedRevenueInCents).toBe(30000);

    expect(previous.ordersCount).toBe(2);
    expect(previous.revenueInCents).toBe(15000);
    expect(previous.whatsApp.conversionRatePercentage).toBe(100);
  });

  it('has no average ticket without paid orders', () => {
    const { current } = comparePeriods(
      [order('2026-12-16T12:00:00.000Z', 'awaiting_payment', 1000)],
      [],
      'hoje',
      now,
    );
    expect(current.averageTicketInCents).toBeNull();
    expect(current.whatsApp.conversionRatePercentage).toBeNull();
  });

  it('describes the change without relying on color', () => {
    expect(describeTrend(120, 100, 'percent')).toEqual({ direction: 'up', label: '↑ 20%' });
    expect(describeTrend(75, 100, 'percent')).toEqual({ direction: 'down', label: '↓ 25%' });
    expect(describeTrend(100, 100, 'percent')).toEqual({ direction: 'steady', label: 'Estável' });
    expect(describeTrend(40, 55, 'points')).toEqual({ direction: 'down', label: '↓ 15 p.p.' });
    expect(describeTrend(10, 0, 'percent')).toEqual({
      direction: 'steady',
      label: 'Sem base anterior',
    });
    expect(describeTrend(50, null, 'points')).toEqual({
      direction: 'steady',
      label: 'Sem base anterior',
    });
    expect(describeTrend(0, 0, 'percent')).toBeNull();
    expect(describeTrend(null, 100, 'percent')).toBeNull();
  });

  it('falls back to the default period for unknown values', () => {
    expect(parseReportPeriod('30-dias')).toBe('30-dias');
    expect(parseReportPeriod('ano')).toBe('7-dias');
    expect(parseReportPeriod(undefined)).toBe('7-dias');
  });
});
