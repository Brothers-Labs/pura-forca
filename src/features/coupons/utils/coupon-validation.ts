import { calculatePercentageOf, formatCurrency, sumCents } from '@/shared/utils/money';

import type {
  Coupon,
  CouponRejectionReason,
  CouponValidation,
  SalesChannel,
} from '../models/coupon.schema';

export interface CouponLineItem {
  readonly productId: string;
  readonly categoryId: string;
  readonly manufacturerId: string;
  readonly totalInCents: number;
  readonly onSale: boolean;
}

export interface CouponValidationContext {
  readonly items: readonly CouponLineItem[];
  readonly subtotalInCents: number;
  /** Completed orders of the identified customer; null for guests. */
  readonly customerOrderCount: number | null;
  /** Times the identified customer already used this coupon; null for guests. */
  readonly customerCouponUsageCount: number | null;
  /** Channel the purchase is placed through; a coupon can be restricted to one of them. */
  readonly channel: SalesChannel;
  readonly now: Date;
}

const salesChannelRestrictionMessages: Readonly<Record<SalesChannel, string>> = {
  site: 'Este cupom é válido somente para compras pelo site.',
  whatsapp: 'Este cupom é válido somente para compras pelo WhatsApp.',
};

const rejectionMessages: Readonly<Record<CouponRejectionReason, string>> = {
  not_found: 'Cupom não encontrado. Confira o código digitado.',
  inactive: 'Este cupom não está mais ativo.',
  not_started: 'Este cupom ainda não está válido.',
  expired: 'Este cupom expirou.',
  usage_limit_reached: 'Este cupom atingiu o limite de utilizações.',
  customer_limit_reached: 'Você já utilizou este cupom o número máximo de vezes.',
  first_purchase_only: 'Este cupom é válido somente para a primeira compra.',
  minimum_order_not_reached: 'O pedido não atingiu o valor mínimo do cupom.',
  no_eligible_items: 'Nenhum produto do carrinho é elegível para este cupom.',
  sales_channel_not_allowed: 'Este cupom não é válido para este canal de compra.',
};

function describeRejection(reason: CouponRejectionReason, coupon?: Coupon): string {
  if (reason === 'minimum_order_not_reached' && coupon?.minimumOrderInCents) {
    return `Valor mínimo para este cupom: ${formatCurrency(coupon.minimumOrderInCents)}.`;
  }
  if (reason === 'sales_channel_not_allowed' && coupon && coupon.salesChannel !== 'all') {
    return salesChannelRestrictionMessages[coupon.salesChannel];
  }
  return rejectionMessages[reason];
}

function reject(reason: CouponRejectionReason, coupon?: Coupon): CouponValidation {
  return { valid: false, reason, message: describeRejection(reason, coupon) };
}

function matchesRestriction(allowedIds: readonly string[], id: string): boolean {
  return allowedIds.length === 0 || allowedIds.includes(id);
}

function isItemEligible(coupon: Coupon, item: CouponLineItem): boolean {
  if (!coupon.combinableWithPromotions && item.onSale) return false;
  return (
    matchesRestriction(coupon.eligibleProductIds, item.productId) &&
    matchesRestriction(coupon.eligibleCategoryIds, item.categoryId) &&
    matchesRestriction(coupon.eligibleManufacturerIds, item.manufacturerId)
  );
}

function findAvailabilityProblem(
  coupon: Coupon,
  context: CouponValidationContext,
): CouponRejectionReason | null {
  if (!coupon.active) return 'inactive';
  if (coupon.salesChannel !== 'all' && coupon.salesChannel !== context.channel) {
    return 'sales_channel_not_allowed';
  }
  if (coupon.startsAt && context.now < new Date(coupon.startsAt)) return 'not_started';
  if (coupon.expiresAt && context.now > new Date(coupon.expiresAt)) return 'expired';
  if (coupon.usageLimit !== null && coupon.usageCount >= coupon.usageLimit) {
    return 'usage_limit_reached';
  }
  if (
    coupon.usageLimitPerCustomer !== null &&
    context.customerCouponUsageCount !== null &&
    context.customerCouponUsageCount >= coupon.usageLimitPerCustomer
  ) {
    return 'customer_limit_reached';
  }
  if (coupon.firstPurchaseOnly && (context.customerOrderCount ?? 0) > 0) {
    return 'first_purchase_only';
  }
  if (coupon.minimumOrderInCents !== null && context.subtotalInCents < coupon.minimumOrderInCents) {
    return 'minimum_order_not_reached';
  }
  return null;
}

function calculateDiscount(coupon: Coupon, eligibleSubtotalInCents: number): number {
  const rawDiscount =
    coupon.type === 'percentage'
      ? calculatePercentageOf(eligibleSubtotalInCents, coupon.discount.percentage ?? 0)
      : coupon.type === 'fixed_amount'
        ? (coupon.discount.fixedAmountInCents ?? 0)
        : 0;
  const cappedDiscount =
    coupon.maximumDiscountInCents === null
      ? rawDiscount
      : Math.min(rawDiscount, coupon.maximumDiscountInCents);
  return Math.min(cappedDiscount, eligibleSubtotalInCents);
}

/**
 * Client-side validation for immediate feedback only. The backend must re-run every rule
 * when the order is created, because the client can be tampered with.
 */
export function validateCoupon(
  coupon: Coupon | null,
  context: CouponValidationContext,
): CouponValidation {
  if (!coupon) return reject('not_found');

  const availabilityProblem = findAvailabilityProblem(coupon, context);
  if (availabilityProblem) return reject(availabilityProblem, coupon);

  const eligibleItems = context.items.filter((item) => isItemEligible(coupon, item));
  if (eligibleItems.length === 0) return reject('no_eligible_items');

  const eligibleSubtotalInCents = sumCents(eligibleItems.map((item) => item.totalInCents));
  return {
    valid: true,
    coupon,
    discountInCents: calculateDiscount(coupon, eligibleSubtotalInCents),
    freeShipping: coupon.type === 'free_shipping',
    eligibleSubtotalInCents,
  };
}

export function normalizeCouponCode(code: string): string {
  return code.trim().toUpperCase();
}
