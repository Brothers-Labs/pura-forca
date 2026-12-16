import type { WhatsAppOrder } from '@/features/checkout/models/whatsapp-order.schema';
import {
  summarizeWhatsAppOrders,
  type WhatsAppOrdersSummary,
} from '@/features/checkout/utils/whatsapp-order-lifecycle';
import type { Order } from '@/features/orders/models/order.schema';
import { isConfirmedRevenueStatus } from '@/features/orders/utils/order-revenue';
import { startOfStoreDay } from '@/shared/utils/date';

const DAY_IN_MS = 24 * 60 * 60 * 1000;

export type ReportPeriodKey = 'hoje' | '7-dias' | '30-dias';

export interface ReportPeriod {
  readonly key: ReportPeriodKey;
  readonly label: string;
  /** What the period is compared with, completing "comparado com …". */
  readonly previousLabel: string;
}

export const reportPeriods: readonly ReportPeriod[] = [
  { key: 'hoje', label: 'Hoje', previousLabel: 'ontem até este horário' },
  { key: '7-dias', label: '7 dias', previousLabel: 'os 7 dias anteriores' },
  { key: '30-dias', label: '30 dias', previousLabel: 'os 30 dias anteriores' },
];

export const DEFAULT_REPORT_PERIOD: ReportPeriodKey = '7-dias';

export function parseReportPeriod(value: unknown): ReportPeriodKey {
  return reportPeriods.find((period) => period.key === value)?.key ?? DEFAULT_REPORT_PERIOD;
}

/** Half-open interval of instants in milliseconds: `start <= instant < end`. */
interface TimeRange {
  readonly start: number;
  readonly end: number;
}

/**
 * The selected period ends now; the previous one has the same length right before it. "Hoje"
 * starts at the store's midnight and is compared with yesterday up to the same time of day.
 */
export function getPeriodRanges(
  period: ReportPeriodKey,
  now: Date,
): { readonly current: TimeRange; readonly previous: TimeRange } {
  // One millisecond past now, so an order placed at this very instant is counted.
  const end = now.getTime() + 1;
  if (period === 'hoje') {
    const start = startOfStoreDay(now).getTime();
    return {
      current: { start, end },
      previous: { start: start - DAY_IN_MS, end: end - DAY_IN_MS },
    };
  }
  const lengthInMs = (period === '7-dias' ? 7 : 30) * DAY_IN_MS;
  return {
    current: { start: end - lengthInMs, end },
    previous: { start: end - 2 * lengthInMs, end: end - lengthInMs },
  };
}

function isWithin(range: TimeRange, isoDate: string): boolean {
  const instant = new Date(isoDate).getTime();
  return instant >= range.start && instant < range.end;
}

export interface PeriodMetrics {
  readonly ordersCount: number;
  readonly revenueInCents: number;
  /** Confirmed revenue per paid order; null when no order was paid. */
  readonly averageTicketInCents: number | null;
  /** WhatsApp orders received in the period. */
  readonly whatsApp: WhatsAppOrdersSummary;
}

/** The parts of an order the report reads. */
type ReportOrder = Pick<Order, 'status' | 'createdAt'> & {
  readonly totals: Pick<Order['totals'], 'totalInCents'>;
};

type ReportWhatsAppOrder = Pick<WhatsAppOrder, 'status' | 'totals' | 'createdAt'>;

export function summarizePeriod(
  orders: readonly ReportOrder[],
  whatsAppOrders: readonly ReportWhatsAppOrder[],
  range: TimeRange,
): PeriodMetrics {
  const placed = orders.filter((order) => isWithin(range, order.createdAt));
  const paid = placed.filter((order) => isConfirmedRevenueStatus(order.status));
  const revenueInCents = paid.reduce((total, order) => total + order.totals.totalInCents, 0);
  return {
    ordersCount: placed.length,
    revenueInCents,
    averageTicketInCents: paid.length > 0 ? Math.round(revenueInCents / paid.length) : null,
    whatsApp: summarizeWhatsAppOrders(
      whatsAppOrders.filter((order) => isWithin(range, order.createdAt)),
    ),
  };
}

export interface PeriodComparison {
  readonly current: PeriodMetrics;
  readonly previous: PeriodMetrics;
}

export function comparePeriods(
  orders: readonly ReportOrder[],
  whatsAppOrders: readonly ReportWhatsAppOrder[],
  period: ReportPeriodKey,
  now: Date,
): PeriodComparison {
  const ranges = getPeriodRanges(period, now);
  return {
    current: summarizePeriod(orders, whatsAppOrders, ranges.current),
    previous: summarizePeriod(orders, whatsAppOrders, ranges.previous),
  };
}

export type TrendDirection = 'up' | 'down' | 'steady';

export interface Trend {
  readonly direction: TrendDirection;
  /** Text that does not depend on color: "↑ 12%", "↓ 5 p.p.", "Estável", "Sem base anterior". */
  readonly label: string;
}

/**
 * Change against the previous period: relative (%) for amounts and counts, in percentage
 * points for rates. Null when the period has nothing to compare (no value, or zero against no
 * base), so no trend is shown.
 */
export function describeTrend(
  current: number | null,
  previous: number | null,
  unit: 'percent' | 'points',
): Trend | null {
  if (current === null) return null;
  const hasBase = previous !== null && (unit === 'points' || previous !== 0);
  if (!hasBase) return current === 0 ? null : { direction: 'steady', label: 'Sem base anterior' };
  const change = unit === 'points' ? current - previous : ((current - previous) / previous) * 100;
  const rounded = Math.round(Math.abs(change));
  if (rounded === 0) return { direction: 'steady', label: 'Estável' };
  const suffix = unit === 'points' ? ' p.p.' : '%';
  return change > 0
    ? { direction: 'up', label: `↑ ${rounded}${suffix}` }
    : { direction: 'down', label: `↓ ${rounded}${suffix}` };
}
