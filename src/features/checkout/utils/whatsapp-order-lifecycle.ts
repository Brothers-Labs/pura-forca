import type { WhatsAppOrder, WhatsAppOrderStatus } from '../models/whatsapp-order.schema';

/** An open order with no update for this long is no longer a live lead. */
export const WHATSAPP_ORDER_EXPIRATION_IN_DAYS = 7;

const DAY_IN_MS = 24 * 60 * 60 * 1000;

/**
 * Allowed status changes. A converted order is final because its stock has already been
 * deducted; lost and expired orders can be reopened when the customer comes back.
 */
const allowedTransitions: Readonly<Record<WhatsAppOrderStatus, readonly WhatsAppOrderStatus[]>> = {
  awaiting_contact: ['in_negotiation', 'converted', 'lost'],
  in_negotiation: ['converted', 'lost'],
  converted: [],
  lost: ['in_negotiation'],
  expired: ['in_negotiation'],
};

const openStatuses: readonly WhatsAppOrderStatus[] = ['awaiting_contact', 'in_negotiation'];

export function getNextWhatsAppOrderStatuses(
  status: WhatsAppOrderStatus,
): readonly WhatsAppOrderStatus[] {
  return allowedTransitions[status];
}

export function canChangeWhatsAppOrderStatus(
  from: WhatsAppOrderStatus,
  to: WhatsAppOrderStatus,
): boolean {
  return allowedTransitions[from].includes(to);
}

export function isWhatsAppOrderOpen(status: WhatsAppOrderStatus): boolean {
  return openStatuses.includes(status);
}

/** True when an open order has gone without updates past the expiration window. */
export function isWhatsAppOrderStale(
  order: Pick<WhatsAppOrder, 'status' | 'updatedAt'>,
  now: Date,
): boolean {
  if (!isWhatsAppOrderOpen(order.status)) return false;
  const idleInMs = now.getTime() - new Date(order.updatedAt).getTime();
  return idleInMs >= WHATSAPP_ORDER_EXPIRATION_IN_DAYS * DAY_IN_MS;
}

export interface WhatsAppOrdersSummary {
  readonly ordersCount: number;
  readonly openCount: number;
  readonly convertedCount: number;
  /** Converted share of the orders already closed (converted, lost or expired); null with none. */
  readonly conversionRatePercentage: number | null;
  readonly convertedRevenueInCents: number;
  /** Estimated total per converted order; null with none converted. */
  readonly averageTicketInCents: number | null;
}

export function summarizeWhatsAppOrders(
  orders: readonly Pick<WhatsAppOrder, 'status' | 'totals'>[],
): WhatsAppOrdersSummary {
  const converted = orders.filter((order) => order.status === 'converted');
  const openCount = orders.filter((order) => isWhatsAppOrderOpen(order.status)).length;
  const closedCount = orders.length - openCount;
  const convertedRevenueInCents = converted.reduce(
    (total, order) => total + order.totals.estimatedTotalInCents,
    0,
  );
  return {
    ordersCount: orders.length,
    openCount,
    convertedCount: converted.length,
    conversionRatePercentage:
      closedCount > 0 ? Math.round((converted.length / closedCount) * 100) : null,
    convertedRevenueInCents,
    averageTicketInCents:
      converted.length > 0 ? Math.round(convertedRevenueInCents / converted.length) : null,
  };
}
