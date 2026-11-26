import { buildCartItem, buildCoupon } from '../../../../tests/factories/domain.factories';

import {
  buildCartItemId,
  calculateCartTotals,
  calculateSubtotal,
  clampQuantity,
  toCouponLineItems,
} from './cart-pricing';

describe('cart pricing', () => {
  const items = [
    buildCartItem({ id: 'a', unitPriceInCents: 14990, quantity: 2 }),
    buildCartItem({ id: 'b', unitPriceInCents: 2490, quantity: 1 }),
  ];

  it('calculates the subtotal in integer cents', () => {
    expect(calculateSubtotal(items)).toBe(32470);
  });

  it('builds stable ids per product and variant', () => {
    expect(buildCartItemId('prd_1', null)).toBe('prd_1');
    expect(buildCartItemId('prd_1', 'var_1')).toBe('prd_1:var_1');
  });

  it('combines coupon, shipping and payment discount', () => {
    const totals = calculateCartTotals(items, {
      couponValidation: {
        valid: true,
        coupon: buildCoupon(),
        discountInCents: 3247,
        freeShipping: false,
        eligibleSubtotalInCents: 32470,
      },
      shippingPriceInCents: 1890,
      paymentDiscountPercentage: 5,
    });
    expect(totals).toEqual({
      itemsCount: 3,
      subtotalInCents: 32470,
      discountInCents: 3247,
      shippingInCents: 1890,
      paymentDiscountInCents: 1461,
      totalInCents: 32470 - 3247 - 1461 + 1890,
    });
  });

  it('zeroes shipping for free-shipping coupons and ignores invalid coupons', () => {
    const freeShipping = calculateCartTotals(items, {
      couponValidation: {
        valid: true,
        coupon: buildCoupon({ type: 'free_shipping' }),
        discountInCents: 0,
        freeShipping: true,
        eligibleSubtotalInCents: 32470,
      },
      shippingPriceInCents: 1890,
    });
    expect(freeShipping.shippingInCents).toBe(0);

    const invalid = calculateCartTotals(items, {
      couponValidation: { valid: false, reason: 'expired', message: 'Expirado' },
      shippingPriceInCents: null,
    });
    expect(invalid.discountInCents).toBe(0);
    expect(invalid.totalInCents).toBe(32470);
  });

  it('flags items on sale for coupon eligibility', () => {
    const [line] = toCouponLineItems([
      buildCartItem({ unitPriceInCents: 9000, compareAtPriceInCents: 10000, quantity: 2 }),
    ]);
    expect(line).toMatchObject({ onSale: true, totalInCents: 18000 });
  });

  describe('clampQuantity', () => {
    it.each([
      [0, 10, 1],
      [5, 10, 5],
      [50, 10, 10],
      [5, 3, 3],
      [3.7, 10, 3],
      [Number.NaN, 10, 1],
      [2, 0, 0],
    ])('clamps %p with stock %p to %p', (quantity, stock, expected) => {
      expect(clampQuantity(quantity, stock)).toBe(expected);
    });
  });
});
