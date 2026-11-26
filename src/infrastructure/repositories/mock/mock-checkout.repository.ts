import { AppError } from '@/core/errors/app-error';
import { calculateTotals } from '@/features/cart/utils/cart-pricing';
import type { CheckoutRequest } from '@/features/checkout/models/checkout.schema';
import type { CheckoutRepository } from '@/features/checkout/repositories/checkout.repository';
import type { CouponValidation } from '@/features/coupons/models/coupon.schema';
import type { CouponLineItem } from '@/features/coupons/utils/coupon-validation';
import type { Order, OrderItem } from '@/features/orders/models/order.schema';
import type { Partner, PartnerCommission } from '@/features/partners/models/partner.schema';
import type { Payment } from '@/features/payments/models/payment.schema';
import type { PaymentProvider } from '@/features/payments/repositories/payment-provider';
import type { ProductRecord, ProductVariant } from '@/features/products/models/product.schema';
import { isInventoryAvailable } from '@/features/products/utils/product-pricing';
import type { ShippingProvider } from '@/features/shipping/repositories/shipping-provider';
import { calculateInstallmentPlan, calculatePercentageOf } from '@/shared/utils/money';
import { nowIso } from '@/shared/utils/date';
import { generateId } from '@/shared/utils/id';

import { validateCouponAgainstDatabase } from './mock-coupon.repository';
import type { MockDatabase } from './mock-database';
import type { MockRuntime } from './mock-runtime';
import type { CurrentUserReader } from './mock-session';

const FIRST_ORDER_NUMBER = 100500;

interface PricedLine {
  readonly product: ProductRecord;
  readonly variant: ProductVariant | null;
  readonly item: OrderItem;
}

function priceLines(
  request: CheckoutRequest,
  products: readonly ProductRecord[],
  variants: readonly ProductVariant[],
): PricedLine[] {
  return request.items.map((requested, index) => {
    const product = products.find((candidate) => candidate.id === requested.productId);
    if (!product || !product.flags.active) {
      throw new AppError('PRODUCT_UNAVAILABLE', undefined, {
        details: { productId: requested.productId },
      });
    }
    const variant = requested.variantId
      ? (variants.find((candidate) => candidate.id === requested.variantId) ?? null)
      : null;
    if (requested.variantId && !variant) throw new AppError('PRODUCT_UNAVAILABLE');

    const inventory = variant?.inventory ?? product.inventory;
    if (!isInventoryAvailable(inventory) || inventory.availableQuantity < requested.quantity) {
      throw new AppError(
        'INSUFFICIENT_STOCK',
        `Estoque insuficiente para ${product.name}. Disponível: ${inventory.availableQuantity}.`,
        { details: { productId: product.id, variantId: variant?.id ?? null } },
      );
    }

    const unitPriceInCents = variant?.priceInCents ?? product.pricing.priceInCents;
    return {
      product,
      variant,
      item: {
        id: `item_${index + 1}`,
        productId: product.id,
        variantId: variant?.id ?? null,
        sku: variant?.sku ?? product.sku,
        name: product.name,
        variantName: variant?.name ?? null,
        imageUrl: product.images[0]?.url ?? null,
        unitPriceInCents,
        quantity: requested.quantity,
        totalInCents: unitPriceInCents * requested.quantity,
      },
    };
  });
}

function toCouponLines(lines: readonly PricedLine[]): CouponLineItem[] {
  return lines.map(({ product, item }) => ({
    productId: product.id,
    categoryId: product.categoryId,
    manufacturerId: product.manufacturerId,
    totalInCents: item.totalInCents,
    onSale:
      product.pricing.compareAtPriceInCents !== null &&
      product.pricing.compareAtPriceInCents > item.unitPriceInCents,
  }));
}

function nextOrderNumber(orders: readonly Order[]): string {
  const highest = orders.reduce((max, order) => {
    const numeric = Number(order.number.replace(/\D/g, ''));
    return Number.isFinite(numeric) ? Math.max(max, numeric) : max;
  }, FIRST_ORDER_NUMBER);
  return `PF-${highest + 1}`;
}

function decrementInventory<TEntity extends { id: string; inventory: ProductRecord['inventory'] }>(
  entity: TEntity,
  quantity: number,
): TEntity {
  const availableQuantity = Math.max(0, entity.inventory.availableQuantity - quantity);
  const status =
    availableQuantity === 0 ? 'out_of_stock' : availableQuantity < 10 ? 'low_stock' : 'in_stock';
  return { ...entity, inventory: { availableQuantity, status } };
}

/**
 * Emulates POST /checkout/confirm. Every amount is recomputed from the catalog so a
 * tampered client cart cannot change prices, discounts or shipping.
 */
export class MockCheckoutRepository implements CheckoutRepository {
  constructor(
    private readonly database: MockDatabase,
    private readonly runtime: MockRuntime,
    private readonly readCurrentUser: CurrentUserReader,
    private readonly paymentProvider: PaymentProvider,
    private readonly shippingProvider: ShippingProvider,
  ) {}

  async confirm(request: CheckoutRequest): Promise<Order> {
    await this.runtime.delay();
    const existingOrder = await this.findIdempotentOrder(request.idempotencyKey);
    if (existingOrder) return existingOrder;

    const customerId = this.readCurrentUser()?.id ?? null;
    const [products, variants, orders, paymentMethods, settings, partners] = await Promise.all([
      this.database.read('products'),
      this.database.read('productVariants'),
      this.database.read('orders'),
      this.database.read('paymentMethods'),
      this.database.read('storeSettings'),
      this.database.read('partners'),
    ]);

    const lines = priceLines(request, products, variants);
    const subtotalInCents = lines.reduce((total, line) => total + line.item.totalInCents, 0);
    const couponValidation = await this.validateCoupon(request, customerId, lines, subtotalInCents);
    const shippingOption = await this.resolveShippingOption(request);

    const paymentMethod = paymentMethods.find(
      (method) => method.type === request.payment.method && method.enabled,
    );
    if (!paymentMethod) throw new AppError('VALIDATION_FAILED', 'Forma de pagamento indisponível.');

    const totals = calculateTotals({
      subtotalInCents,
      itemsCount: lines.reduce((total, line) => total + line.item.quantity, 0),
      couponValidation,
      shippingPriceInCents: shippingOption.priceInCents,
      paymentDiscountPercentage: paymentMethod.discountPercentage,
    });
    const allowedInstallments = calculateInstallmentPlan(
      totals.totalInCents,
      Math.min(paymentMethod.maxInstallments, settings.installments.maxInstallments),
      settings.installments.minInstallmentInCents,
    ).installments;
    if (request.payment.installments > allowedInstallments) {
      throw new AppError('VALIDATION_FAILED', `Parcelamento máximo: ${allowedInstallments}x.`);
    }

    const orderId = generateId('order');
    const payment = await this.paymentProvider.createPayment({
      orderId,
      method: request.payment.method,
      amountInCents: totals.totalInCents,
      installments: request.payment.installments,
      card: request.payment.card,
      idempotencyKey: request.idempotencyKey,
    });
    this.assertPaymentAccepted(payment);

    const validCoupon = couponValidation?.valid ? couponValidation : null;
    const partner =
      partners.find((candidate) => candidate.id === validCoupon?.coupon.partnerId) ??
      partners.find((candidate) => candidate.referralSlug === request.partnerReferral) ??
      null;
    const createdAt = nowIso();
    const isApproved = payment.status === 'approved';

    const order: Order = {
      id: orderId,
      number: nextOrderNumber(orders),
      customerId,
      customer: {
        name: request.customer.name,
        email: request.customer.email,
        phone: request.customer.phone,
      },
      status: isApproved ? 'payment_approved' : 'awaiting_payment',
      items: lines.map((line) => line.item),
      totals: {
        subtotalInCents: totals.subtotalInCents,
        discountInCents: totals.discountInCents,
        shippingInCents: totals.shippingInCents,
        paymentDiscountInCents: totals.paymentDiscountInCents,
        totalInCents: totals.totalInCents,
      },
      coupon: validCoupon
        ? { code: validCoupon.coupon.code, discountInCents: totals.discountInCents }
        : null,
      shipping: {
        option: { ...shippingOption, priceInCents: totals.shippingInCents },
        address: request.shippingAddress,
        trackingCode: null,
      },
      payment,
      partnerId: partner?.status === 'active' ? partner.id : null,
      statusHistory: [
        { status: 'awaiting_payment', occurredAt: createdAt, note: null },
        ...(isApproved
          ? [{ status: 'payment_approved' as const, occurredAt: createdAt, note: null }]
          : []),
      ],
      isDemonstration: true,
      createdAt,
      updatedAt: createdAt,
    };

    await this.commit(order, lines, validCoupon, partner, request.idempotencyKey);
    return order;
  }

  private async findIdempotentOrder(key: string): Promise<Order | null> {
    const [entries, orders] = await Promise.all([
      this.database.read('checkoutIdempotency'),
      this.database.read('orders'),
    ]);
    const entry = entries.find((candidate) => candidate.key === key);
    return entry ? (orders.find((order) => order.id === entry.orderId) ?? null) : null;
  }

  private async validateCoupon(
    request: CheckoutRequest,
    customerId: string | null,
    lines: readonly PricedLine[],
    subtotalInCents: number,
  ): Promise<CouponValidation | null> {
    if (!request.couponCode) return null;
    const validation = await validateCouponAgainstDatabase(this.database, customerId, {
      code: request.couponCode,
      items: toCouponLines(lines),
      subtotalInCents,
    });
    if (!validation.valid) throw new AppError('COUPON_INVALID', validation.message);
    return validation;
  }

  private async resolveShippingOption(request: CheckoutRequest) {
    const quote = await this.shippingProvider.quote({
      postalCode: request.shippingAddress.postalCode,
      items: request.items.map((item) => ({
        productId: item.productId,
        variantId: item.variantId ?? undefined,
        quantity: item.quantity,
      })),
    });
    const option = quote.options.find((candidate) => candidate.id === request.shippingOptionId);
    if (!option) {
      throw new AppError(
        'SHIPPING_UNAVAILABLE',
        'A modalidade de frete escolhida não está mais disponível.',
      );
    }
    return option;
  }

  private assertPaymentAccepted(payment: Payment): void {
    if (payment.status === 'declined') {
      throw new AppError('PAYMENT_DECLINED', payment.failureReason ?? undefined);
    }
    if (payment.status === 'cancelled' || payment.status === 'failed') {
      throw new AppError('PAYMENT_FAILED', payment.failureReason ?? undefined);
    }
  }

  /** Persists the order and its side effects; a real backend wraps this in a transaction. */
  private async commit(
    order: Order,
    lines: readonly PricedLine[],
    coupon: Extract<CouponValidation, { valid: true }> | null,
    partner: Partner | null,
    idempotencyKey: string,
  ): Promise<void> {
    const quantityByProduct = new Map<string, number>();
    const quantityByVariant = new Map<string, number>();
    for (const { product, variant, item } of lines) {
      const target = variant ? quantityByVariant : quantityByProduct;
      const key = variant?.id ?? product.id;
      target.set(key, (target.get(key) ?? 0) + item.quantity);
    }

    await this.database.update('products', (products) =>
      products.map((product) => {
        const quantity = quantityByProduct.get(product.id);
        return quantity ? decrementInventory(product, quantity) : product;
      }),
    );
    await this.database.update('productVariants', (variants) =>
      variants.map((variant) => {
        const quantity = quantityByVariant.get(variant.id);
        return quantity ? decrementInventory(variant, quantity) : variant;
      }),
    );
    if (coupon) {
      await this.database.update('coupons', (coupons) =>
        coupons.map((candidate) =>
          candidate.id === coupon.coupon.id
            ? { ...candidate, usageCount: candidate.usageCount + 1 }
            : candidate,
        ),
      );
    }
    if (partner && order.partnerId) {
      const commission: PartnerCommission = {
        id: generateId('commission'),
        partnerId: partner.id,
        orderNumber: order.number,
        orderTotalInCents: order.totals.totalInCents,
        commissionInCents: calculatePercentageOf(
          order.totals.subtotalInCents - order.totals.discountInCents,
          partner.commissionPercentage,
        ),
        status: 'pending',
        createdAt: order.createdAt,
        updatedAt: order.createdAt,
      };
      await this.database.update('partnerCommissions', (commissions) => [
        ...commissions,
        commission,
      ]);
    }
    await this.database.update('orders', (orders) => [...orders, order]);
    await this.database.update('checkoutIdempotency', (entries) => [
      ...entries,
      { key: idempotencyKey, orderId: order.id },
    ]);
  }
}
