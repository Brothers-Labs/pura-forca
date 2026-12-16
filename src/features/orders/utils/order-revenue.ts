import type { OrderStatus } from '../models/order.schema';

const nonRevenueStatuses: ReadonlySet<OrderStatus> = new Set([
  'awaiting_payment',
  'cancelled',
  'refunded',
]);

/** Paid orders that were not cancelled or refunded: the base of revenue and average ticket. */
export function isConfirmedRevenueStatus(status: OrderStatus): boolean {
  return !nonRevenueStatuses.has(status);
}
