import type { Order } from '../models/order.schema';

export interface OrderRepository {
  listMine(): Promise<readonly Order[]>;
  getById(orderId: string): Promise<Order>;
  /** Public tracking: both values must match to avoid order enumeration. */
  findForTracking(orderNumber: string, email: string): Promise<Order>;
}
