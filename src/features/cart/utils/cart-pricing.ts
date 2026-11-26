import type { CouponValidation } from '@/features/coupons/models/coupon.schema';
import type { CouponLineItem } from '@/features/coupons/utils/coupon-validation';
import { calculatePercentageOf, sumCents } from '@/shared/utils/money';

import { MAX_QUANTITY_PER_ITEM, type CartItem, type CartTotals } from '../models/cart.types';

export function buildCartItemId(productId: string, variantId: string | null): string {
  return variantId ? `${productId}:${variantId}` : productId;
}

export function calculateLineTotal(item: Pick<CartItem, 'unitPriceInCents' | 'quantity'>): number {
  return item.unitPriceInCents * item.quantity;
}

export function calculateSubtotal(items: readonly CartItem[]): number {
  return sumCents(items.map(calculateLineTotal));
}

export function countItems(items: readonly Pick<CartItem, 'quantity'>[]): number {
  return items.reduce((total, item) => total + item.quantity, 0);
}

export function clampQuantity(quantity: number, maxQuantity: number): number {
  const upperBound = Math.max(0, Math.min(maxQuantity, MAX_QUANTITY_PER_ITEM));
  if (upperBound === 0) return 0;
  if (!Number.isFinite(quantity)) return 1;
  return Math.min(Math.max(Math.trunc(quantity), 1), upperBound);
}

export function isItemOnSale(
  item: Pick<CartItem, 'compareAtPriceInCents' | 'unitPriceInCents'>,
): boolean {
  return item.compareAtPriceInCents !== null && item.compareAtPriceInCents > item.unitPriceInCents;
}

export function toCouponLineItems(items: readonly CartItem[]): CouponLineItem[] {
  return items.map((item) => ({
    productId: item.productId,
    categoryId: item.categoryId,
    manufacturerId: item.manufacturerId,
    totalInCents: calculateLineTotal(item),
    onSale: isItemOnSale(item),
  }));
}

export interface TotalsInput {
  readonly subtotalInCents: number;
  readonly itemsCount: number;
  readonly couponValidation: CouponValidation | null;
  readonly shippingPriceInCents: number | null;
  /** Payment-method discount (e.g. Pix), applied over discounted merchandise only. */
  readonly paymentDiscountPercentage?: number;
}

/** Single pricing formula shared by the cart UI and the mock checkout "server". */
export function calculateTotals({
  subtotalInCents,
  itemsCount,
  couponValidation,
  shippingPriceInCents,
  paymentDiscountPercentage = 0,
}: TotalsInput): CartTotals {
  const validCoupon = couponValidation?.valid ? couponValidation : null;
  const discountInCents = Math.min(validCoupon?.discountInCents ?? 0, subtotalInCents);
  const shippingInCents = validCoupon?.freeShipping ? 0 : (shippingPriceInCents ?? 0);
  const paymentDiscountInCents = calculatePercentageOf(
    subtotalInCents - discountInCents,
    paymentDiscountPercentage,
  );

  return {
    itemsCount,
    subtotalInCents,
    discountInCents,
    shippingInCents,
    paymentDiscountInCents,
    totalInCents: subtotalInCents - discountInCents - paymentDiscountInCents + shippingInCents,
  };
}

export function calculateCartTotals(
  items: readonly CartItem[],
  options: Omit<TotalsInput, 'subtotalInCents' | 'itemsCount'>,
): CartTotals {
  return calculateTotals({
    ...options,
    subtotalInCents: calculateSubtotal(items),
    itemsCount: countItems(items),
  });
}
