import { AppError } from '@/core/errors/app-error';
import type {
  AdminCollectionRepository,
  AdminEntityMap,
  AdminRepository,
  AdminResource,
} from '@/features/admin/repositories/admin.repository';
import type {
  WhatsAppOrder,
  WhatsAppOrderStatus,
} from '@/features/checkout/models/whatsapp-order.schema';
import {
  canChangeWhatsAppOrderStatus,
  isWhatsAppOrderStale,
  summarizeWhatsAppOrders,
} from '@/features/checkout/utils/whatsapp-order-lifecycle';
import type { OrderStatus } from '@/features/orders/models/order.schema';
import { isConfirmedRevenueStatus } from '@/features/orders/utils/order-revenue';
import type { CommissionStatus } from '@/features/partners/models/partner.schema';
import type { StoreSettings } from '@/features/store/models/store-settings.schema';
import type { MockCollectionName, MockCollections } from '@/mocks/seeds';
import { mockCollectionSchemas } from '@/mocks/seeds';
import { nowIso } from '@/shared/utils/date';

import type { MockDatabase } from './mock-database';
import { deductStock } from './mock-inventory';
import type { MockRuntime } from './mock-runtime';
import { requireCurrentUser, type CurrentUserReader } from './mock-session';

type EntityCollectionName = {
  [Name in MockCollectionName]: MockCollections[Name] extends readonly { id: string }[]
    ? Name
    : never;
}[MockCollectionName];

/**
 * Admin protection in mock mode only gates the UI flow; it is not security. In API mode
 * the backend must authorize every admin endpoint (RBAC).
 */
class MockAdminCollection<
  Resource extends AdminResource & EntityCollectionName,
> implements AdminCollectionRepository<AdminEntityMap[Resource]> {
  constructor(
    private readonly resource: Resource,
    private readonly database: MockDatabase,
    private readonly runtime: MockRuntime,
    private readonly assertAdmin: () => void,
  ) {}

  async list() {
    await this.runtime.delay();
    this.assertAdmin();
    return (await this.database.read(this.resource)) as readonly AdminEntityMap[Resource][];
  }

  async save(entity: AdminEntityMap[Resource]) {
    await this.runtime.delay();
    this.assertAdmin();
    const current = (await this.database.read(
      this.resource,
    )) as readonly AdminEntityMap[Resource][];
    const exists = current.some((item) => item.id === entity.id);
    const next = exists
      ? current.map((item) => (item.id === entity.id ? entity : item))
      : [...current, entity];
    const parsed = mockCollectionSchemas[this.resource].safeParse(next);
    if (!parsed.success) {
      throw new AppError('VALIDATION_FAILED', undefined, { details: parsed.error.issues });
    }
    await this.database.write(this.resource, parsed.data as MockCollections[Resource]);
    return entity;
  }

  async remove(id: string) {
    await this.runtime.delay();
    this.assertAdmin();
    const current = (await this.database.read(
      this.resource,
    )) as readonly AdminEntityMap[Resource][];
    await this.database.write(
      this.resource,
      current.filter((item) => item.id !== id) as unknown as MockCollections[Resource],
    );
  }
}

const resettableCollections: readonly MockCollectionName[] = [
  'products',
  'productVariants',
  'categories',
  'brands',
  'manufacturers',
  'banners',
  'homeSections',
  'benefits',
  'promotions',
  'coupons',
  'partners',
  'partnerCommissions',
  'partnerTransactions',
  'partnerBenefitRequests',
  'orders',
  'accounts',
  'addresses',
  'storeSettings',
  'whatsAppChannels',
  'checkoutIdempotency',
  'whatsAppOrders',
  'whatsAppOrderIdempotency',
];

export class MockAdminRepository implements AdminRepository {
  readonly collections: AdminRepository['collections'];

  constructor(
    private readonly database: MockDatabase,
    private readonly runtime: MockRuntime,
    private readonly readCurrentUser: CurrentUserReader,
  ) {
    const assertAdmin = () => {
      requireCurrentUser(this.readCurrentUser, ['admin']);
    };
    const create = <Resource extends AdminResource & EntityCollectionName>(resource: Resource) =>
      new MockAdminCollection(resource, database, runtime, assertAdmin);
    this.collections = {
      products: create('products'),
      categories: create('categories'),
      brands: create('brands'),
      manufacturers: create('manufacturers'),
      banners: create('banners'),
      benefits: create('benefits'),
      homeSections: create('homeSections'),
      coupons: create('coupons'),
      promotions: create('promotions'),
      partners: create('partners'),
      whatsAppChannels: create('whatsAppChannels'),
    };
  }

  async getDashboard() {
    await this.runtime.delay();
    requireCurrentUser(this.readCurrentUser, ['admin']);
    const [orders, products, accounts, commissions, whatsAppOrders] = await Promise.all([
      this.database.read('orders'),
      this.database.read('products'),
      this.database.read('accounts'),
      this.database.read('partnerCommissions'),
      this.expireStaleWhatsAppOrders(),
    ]);
    const paidOrders = orders.filter((order) => isConfirmedRevenueStatus(order.status));
    const revenueInCents = paidOrders.reduce(
      (total, order) => total + order.totals.totalInCents,
      0,
    );
    return {
      ordersCount: orders.length,
      revenueInCents,
      averageTicketInCents:
        paidOrders.length > 0 ? Math.round(revenueInCents / paidOrders.length) : 0,
      awaitingPaymentCount: orders.filter((order) => order.status === 'awaiting_payment').length,
      lowStockCount: products.filter((product) => product.inventory.status !== 'in_stock').length,
      activeProductsCount: products.filter((product) => product.flags.active).length,
      customersCount: accounts.filter((account) => account.role === 'customer').length,
      pendingCommissionsInCents: commissions
        .filter((commission) => commission.status === 'pending' || commission.status === 'approved')
        .reduce((total, commission) => total + commission.commissionInCents, 0),
      whatsApp: summarizeWhatsAppOrders(whatsAppOrders),
    };
  }

  async listOrders() {
    await this.runtime.delay();
    requireCurrentUser(this.readCurrentUser, ['admin']);
    const orders = await this.database.read('orders');
    // Records are appended in creation order, so reversing lists the newest first without
    // depending on timestamps that may tie within the same millisecond.
    return [...orders].reverse();
  }

  async updateOrderStatus(orderId: string, status: OrderStatus, note: string | null) {
    await this.runtime.delay();
    requireCurrentUser(this.readCurrentUser, ['admin']);
    const occurredAt = nowIso();
    const orders = await this.database.update('orders', (current) =>
      current.map((order) =>
        order.id === orderId
          ? {
              ...order,
              status,
              payment:
                status === 'payment_approved'
                  ? { ...order.payment, status: 'approved', updatedAt: occurredAt }
                  : order.payment,
              statusHistory: [...order.statusHistory, { status, occurredAt, note }],
              updatedAt: occurredAt,
            }
          : order,
      ),
    );
    const updated = orders.find((order) => order.id === orderId);
    if (!updated) throw new AppError('NOT_FOUND', 'Pedido não encontrado.');
    return updated;
  }

  async listWhatsAppOrders() {
    await this.runtime.delay();
    requireCurrentUser(this.readCurrentUser, ['admin']);
    const orders = await this.expireStaleWhatsAppOrders();
    // Records are appended in creation order, so reversing lists the newest first without
    // depending on timestamps that may tie within the same millisecond.
    return [...orders].reverse();
  }

  async updateWhatsAppOrderStatus(whatsAppOrderId: string, status: WhatsAppOrderStatus) {
    await this.runtime.delay();
    requireCurrentUser(this.readCurrentUser, ['admin']);
    const current = (await this.database.read('whatsAppOrders')).find(
      (order) => order.id === whatsAppOrderId,
    );
    if (!current) throw new AppError('NOT_FOUND', 'Pedido do WhatsApp não encontrado.');
    if (!canChangeWhatsAppOrderStatus(current.status, status)) {
      throw new AppError('CONFLICT', 'Esta mudança de situação não é permitida para o pedido.');
    }
    if (status === 'converted') {
      // Converting closes the sale, so the items leave the stock exactly once (converted is final).
      await deductStock(this.database, current.items);
    }

    const updated: WhatsAppOrder = { ...current, status, updatedAt: nowIso() };
    await this.database.update('whatsAppOrders', (orders) =>
      orders.map((order) => (order.id === whatsAppOrderId ? updated : order)),
    );
    return updated;
  }

  /** Emulates the backend job that expires open orders left without updates. */
  private async expireStaleWhatsAppOrders(): Promise<readonly WhatsAppOrder[]> {
    const now = new Date();
    const orders = await this.database.read('whatsAppOrders');
    if (!orders.some((order) => isWhatsAppOrderStale(order, now))) return orders;
    const updatedAt = now.toISOString();
    return this.database.update('whatsAppOrders', (current) =>
      current.map((order) =>
        isWhatsAppOrderStale(order, now) ? { ...order, status: 'expired', updatedAt } : order,
      ),
    );
  }

  async listCustomers() {
    await this.runtime.delay();
    requireCurrentUser(this.readCurrentUser, ['admin']);
    const accounts = await this.database.read('accounts');
    return accounts.map(({ mockPasswordDigest: _digest, ...customer }) => customer);
  }

  async listCommissions() {
    await this.runtime.delay();
    requireCurrentUser(this.readCurrentUser, ['admin']);
    const commissions = await this.database.read('partnerCommissions');
    return [...commissions].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async updateCommissionStatus(commissionId: string, status: CommissionStatus) {
    await this.runtime.delay();
    requireCurrentUser(this.readCurrentUser, ['admin']);
    const updatedAt = nowIso();
    const commissions = await this.database.update('partnerCommissions', (current) =>
      current.map((commission) =>
        commission.id === commissionId ? { ...commission, status, updatedAt } : commission,
      ),
    );
    const updated = commissions.find((commission) => commission.id === commissionId);
    if (!updated) throw new AppError('NOT_FOUND', 'Comissão não encontrada.');
    const releaseTransactionId = `transaction_release_${commissionId}`;
    if (status === 'available') {
      // Releasing is idempotent: the deterministic id prevents crediting the wallet twice.
      await this.database.update('partnerTransactions', (transactions) =>
        transactions.some((transaction) => transaction.id === releaseTransactionId)
          ? transactions
          : [
              ...transactions,
              {
                id: releaseTransactionId,
                partnerId: updated.partnerId,
                type: 'commission_release',
                amountInCents: updated.commissionInCents,
                description: `Comissão liberada do pedido ${updated.orderNumber}`,
                status: 'completed',
                createdAt: updatedAt,
              },
            ],
      );
    }
    return updated;
  }

  async getSettings() {
    await this.runtime.delay();
    requireCurrentUser(this.readCurrentUser, ['admin']);
    return this.database.read('storeSettings');
  }

  async saveSettings(settings: StoreSettings) {
    await this.runtime.delay();
    requireCurrentUser(this.readCurrentUser, ['admin']);
    const parsed = mockCollectionSchemas.storeSettings.parse(settings);
    await this.database.write('storeSettings', parsed);
    return parsed;
  }

  async resetDemoData() {
    await this.runtime.delay();
    requireCurrentUser(this.readCurrentUser, ['admin']);
    await this.database.reset(resettableCollections);
  }
}
