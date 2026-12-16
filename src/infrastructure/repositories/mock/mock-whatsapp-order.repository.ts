import { AppError } from '@/core/errors/app-error';
import type {
  WhatsAppOrder,
  WhatsAppOrderRequest,
} from '@/features/checkout/models/whatsapp-order.schema';
import type { WhatsAppOrderRepository } from '@/features/checkout/repositories/whatsapp-order.repository';
import { nowIso } from '@/shared/utils/date';
import { generateId } from '@/shared/utils/id';

import { validateCouponAgainstDatabase } from './mock-coupon.repository';
import type { MockDatabase } from './mock-database';
import { priceLines, sumLineTotals, toCouponLines, type PricedLine } from './mock-order-pricing';
import type { MockRuntime } from './mock-runtime';
import type { CurrentUserReader } from './mock-session';

const FIRST_WHATSAPP_ORDER_NUMBER = 1000;

function nextWhatsAppOrderNumber(orders: readonly WhatsAppOrder[]): string {
  const highest = orders.reduce((max, order) => {
    const numeric = Number(order.number.replace(/\D/g, ''));
    return Number.isFinite(numeric) ? Math.max(max, numeric) : max;
  }, FIRST_WHATSAPP_ORDER_NUMBER);
  return `WA-${highest + 1}`;
}

/**
 * Emulates POST /whatsapp-orders. Amounts come from the catalog and the coupon is validated for
 * the WhatsApp channel, so a tampered client cannot change what the sales team receives.
 */
export class MockWhatsAppOrderRepository implements WhatsAppOrderRepository {
  constructor(
    private readonly database: MockDatabase,
    private readonly runtime: MockRuntime,
    private readonly readCurrentUser: CurrentUserReader,
  ) {}

  async create(request: WhatsAppOrderRequest): Promise<WhatsAppOrder> {
    await this.runtime.delay();
    const existing = await this.findIdempotentOrder(request.idempotencyKey);
    if (existing) return existing;

    const [settings, channels, products, variants, orders] = await Promise.all([
      this.database.read('storeSettings'),
      this.database.read('whatsAppChannels'),
      this.database.read('products'),
      this.database.read('productVariants'),
      this.database.read('whatsAppOrders'),
    ]);
    const channel = channels.find((candidate) => candidate.id === request.channelId);
    if (!settings.whatsAppOrder.enabled || !channel?.active) {
      throw new AppError('VALIDATION_FAILED', 'A compra pelo WhatsApp está indisponível.');
    }

    const customerId = this.readCurrentUser()?.id ?? null;
    const lines = priceLines(request.items, products, variants);
    const subtotalInCents = sumLineTotals(lines);
    const coupon = await this.validateCoupon(request, customerId, lines, subtotalInCents);
    const discountInCents = coupon?.discountInCents ?? 0;
    const createdAt = nowIso();

    const order: WhatsAppOrder = {
      id: generateId('whatsapp_order'),
      number: nextWhatsAppOrderNumber(orders),
      channelId: channel.id,
      customerId,
      customer: request.customer,
      items: lines.map(({ item }) => ({
        productId: item.productId,
        variantId: item.variantId,
        sku: item.sku,
        name: item.name,
        variantName: item.variantName,
        unitPriceInCents: item.unitPriceInCents,
        quantity: item.quantity,
        totalInCents: item.totalInCents,
      })),
      coupon,
      totals: {
        subtotalInCents,
        discountInCents,
        estimatedTotalInCents: subtotalInCents - discountInCents,
      },
      status: 'awaiting_contact',
      createdAt,
      updatedAt: createdAt,
    };

    await this.database.update('whatsAppOrders', (current) => [...current, order]);
    await this.database.update('whatsAppOrderIdempotency', (entries) => [
      ...entries,
      { key: request.idempotencyKey, whatsAppOrderId: order.id },
    ]);
    return order;
  }

  private async findIdempotentOrder(key: string): Promise<WhatsAppOrder | null> {
    const [entries, orders] = await Promise.all([
      this.database.read('whatsAppOrderIdempotency'),
      this.database.read('whatsAppOrders'),
    ]);
    const entry = entries.find((candidate) => candidate.key === key);
    return entry ? (orders.find((order) => order.id === entry.whatsAppOrderId) ?? null) : null;
  }

  private async validateCoupon(
    request: WhatsAppOrderRequest,
    customerId: string | null,
    lines: readonly PricedLine[],
    subtotalInCents: number,
  ): Promise<WhatsAppOrder['coupon']> {
    if (!request.couponCode) return null;
    const validation = await validateCouponAgainstDatabase(this.database, customerId, {
      code: request.couponCode,
      items: toCouponLines(lines),
      subtotalInCents,
      channel: 'whatsapp',
    });
    if (!validation.valid) throw new AppError('COUPON_INVALID', validation.message);
    return { code: validation.coupon.code, discountInCents: validation.discountInCents };
  }
}
