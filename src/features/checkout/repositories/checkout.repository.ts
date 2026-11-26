import type { Order } from '@/features/orders/models/order.schema';

import type { CheckoutRequest } from '../models/checkout.schema';

export interface CheckoutRepository {
  /**
   * Mirrors POST /checkout/confirm. The server re-prices items, re-validates coupon,
   * stock and shipping, creates the order and the payment atomically and idempotently.
   */
  confirm(request: CheckoutRequest): Promise<Order>;
}
