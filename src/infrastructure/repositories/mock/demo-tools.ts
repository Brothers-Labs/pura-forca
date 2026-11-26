import { AppError } from '@/core/errors/app-error';
import type { Order } from '@/features/orders/models/order.schema';
import { nowIso } from '@/shared/utils/date';

import type { MockDatabase } from './mock-database';
import { requireCurrentUser, type CurrentUserReader } from './mock-session';

/**
 * Mock-only actions that stand in for asynchronous gateway events (webhooks).
 * They never exist in API mode.
 */
export class DemoTools {
  constructor(
    private readonly database: MockDatabase,
    private readonly readCurrentUser: CurrentUserReader,
  ) {}

  /** Simulates the gateway webhook confirming a pending Pix/boleto payment. */
  async simulatePaymentConfirmation(orderId: string): Promise<Order> {
    const user = requireCurrentUser(this.readCurrentUser);
    const occurredAt = nowIso();
    const orders = await this.database.update('orders', (current) =>
      current.map((order) => {
        const canConfirm =
          order.id === orderId &&
          order.status === 'awaiting_payment' &&
          (order.customerId === user.id || user.role === 'admin');
        if (!canConfirm) return order;
        return {
          ...order,
          status: 'payment_approved',
          payment: { ...order.payment, status: 'approved', updatedAt: occurredAt },
          statusHistory: [
            ...order.statusHistory,
            {
              status: 'payment_approved',
              occurredAt,
              note: 'Confirmação simulada (demonstração).',
            },
          ],
          updatedAt: occurredAt,
        };
      }),
    );
    const order = orders.find((candidate) => candidate.id === orderId);
    if (!order) throw new AppError('NOT_FOUND', 'Pedido não encontrado.');
    return order;
  }
}
