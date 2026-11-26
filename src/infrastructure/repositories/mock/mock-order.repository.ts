import { AppError } from '@/core/errors/app-error';
import type { OrderRepository } from '@/features/orders/repositories/order.repository';

import type { MockDatabase } from './mock-database';
import type { MockRuntime } from './mock-runtime';
import { requireCurrentUser, type CurrentUserReader } from './mock-session';

export class MockOrderRepository implements OrderRepository {
  constructor(
    private readonly database: MockDatabase,
    private readonly runtime: MockRuntime,
    private readonly readCurrentUser: CurrentUserReader,
  ) {}

  async listMine() {
    await this.runtime.delay();
    const user = requireCurrentUser(this.readCurrentUser);
    const orders = await this.database.read('orders');
    return orders
      .filter((order) => order.customerId === user.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  /** Resource-level authorization: only the owner or an administrator may read an order. */
  async getById(orderId: string) {
    await this.runtime.delay();
    const user = requireCurrentUser(this.readCurrentUser);
    const orders = await this.database.read('orders');
    const order = orders.find((candidate) => candidate.id === orderId);
    if (!order || (order.customerId !== user.id && user.role !== 'admin')) {
      throw new AppError('NOT_FOUND', 'Pedido não encontrado.');
    }
    return order;
  }

  async findForTracking(orderNumber: string, email: string) {
    await this.runtime.delay();
    const orders = await this.database.read('orders');
    const normalizedNumber = orderNumber.trim().toUpperCase();
    const normalizedEmail = email.trim().toLowerCase();
    const order = orders.find(
      (candidate) =>
        candidate.number === normalizedNumber && candidate.customer.email === normalizedEmail,
    );
    if (!order) throw new AppError('NOT_FOUND', 'Nenhum pedido encontrado com esses dados.');
    return order;
  }
}
