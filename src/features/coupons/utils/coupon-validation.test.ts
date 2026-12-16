import { buildCoupon } from '../../../../tests/factories/domain.factories';

import {
  validateCoupon,
  type CouponLineItem,
  type CouponValidationContext,
} from './coupon-validation';

const now = new Date('2026-11-25T12:00:00Z');

const line = (overrides: Partial<CouponLineItem> = {}): CouponLineItem => ({
  productId: 'prd_1',
  categoryId: 'cat_whey',
  manufacturerId: 'manufacturer_dux',
  totalInCents: 20000,
  onSale: false,
  ...overrides,
});

const context = (overrides: Partial<CouponValidationContext> = {}): CouponValidationContext => {
  const items = overrides.items ?? [line()];
  return {
    items,
    subtotalInCents: items.reduce((total, item) => total + item.totalInCents, 0),
    customerOrderCount: null,
    customerCouponUsageCount: null,
    channel: 'site',
    now,
    ...overrides,
  };
};

const rejection = (result: ReturnType<typeof validateCoupon>) =>
  result.valid ? null : result.reason;

describe('validateCoupon', () => {
  it('rejects unknown codes', () => {
    expect(rejection(validateCoupon(null, context()))).toBe('not_found');
  });

  it('restricts a coupon to its sales channel', () => {
    const coupon = buildCoupon({ salesChannel: 'whatsapp' });

    expect(validateCoupon(coupon, context({ channel: 'whatsapp' }))).toMatchObject({ valid: true });
    expect(validateCoupon(coupon, context({ channel: 'site' }))).toMatchObject({
      valid: false,
      reason: 'sales_channel_not_allowed',
      message: 'Este cupom é válido somente para compras pelo WhatsApp.',
    });
  });

  it('accepts a coupon open to every channel on both of them', () => {
    const coupon = buildCoupon({ salesChannel: 'all' });

    expect(validateCoupon(coupon, context({ channel: 'site' }))).toMatchObject({ valid: true });
    expect(validateCoupon(coupon, context({ channel: 'whatsapp' }))).toMatchObject({ valid: true });
  });
  it('applies a percentage discount over the eligible subtotal', () => {
    const result = validateCoupon(buildCoupon(), context());
    expect(result).toMatchObject({ valid: true, discountInCents: 2000, freeShipping: false });
  });

  it('caps the discount at the maximum allowed', () => {
    const result = validateCoupon(buildCoupon({ maximumDiscountInCents: 500 }), context());
    expect(result).toMatchObject({ valid: true, discountInCents: 500 });
  });

  it('never discounts more than the eligible subtotal for fixed coupons', () => {
    const coupon = buildCoupon({
      type: 'fixed_amount',
      discount: { percentage: null, fixedAmountInCents: 50000 },
    });
    expect(validateCoupon(coupon, context())).toMatchObject({
      valid: true,
      discountInCents: 20000,
    });
  });

  it('grants free shipping without a merchandise discount', () => {
    const coupon = buildCoupon({
      type: 'free_shipping',
      discount: { percentage: null, fixedAmountInCents: null },
    });
    expect(validateCoupon(coupon, context())).toMatchObject({
      valid: true,
      discountInCents: 0,
      freeShipping: true,
    });
  });

  it.each([
    ['inactive', buildCoupon({ active: false })],
    ['not_started', buildCoupon({ startsAt: '2027-01-01T00:00:00Z' })],
    ['expired', buildCoupon({ expiresAt: '2026-01-01T00:00:00Z' })],
    ['usage_limit_reached', buildCoupon({ usageLimit: 5, usageCount: 5 })],
    ['minimum_order_not_reached', buildCoupon({ minimumOrderInCents: 30000 })],
  ])('rejects with %s', (reason, coupon) => {
    expect(rejection(validateCoupon(coupon, context()))).toBe(reason);
  });

  it('enforces the per-customer limit only for identified customers', () => {
    const coupon = buildCoupon({ usageLimitPerCustomer: 1 });
    expect(rejection(validateCoupon(coupon, context({ customerCouponUsageCount: 1 })))).toBe(
      'customer_limit_reached',
    );
    expect(validateCoupon(coupon, context({ customerCouponUsageCount: null })).valid).toBe(true);
  });

  it('restricts first-purchase coupons to customers without orders', () => {
    const coupon = buildCoupon({ firstPurchaseOnly: true });
    expect(rejection(validateCoupon(coupon, context({ customerOrderCount: 2 })))).toBe(
      'first_purchase_only',
    );
    expect(validateCoupon(coupon, context({ customerOrderCount: 0 })).valid).toBe(true);
  });

  it('discounts only items matching category, product and manufacturer restrictions', () => {
    const coupon = buildCoupon({ eligibleCategoryIds: ['cat_creatine'] });
    const items = [
      line(),
      line({ productId: 'prd_2', categoryId: 'cat_creatine', totalInCents: 10000 }),
    ];
    expect(validateCoupon(coupon, context({ items }))).toMatchObject({
      valid: true,
      eligibleSubtotalInCents: 10000,
      discountInCents: 1000,
    });
  });

  it('excludes items on sale when the coupon is not combinable with promotions', () => {
    const coupon = buildCoupon({ combinableWithPromotions: false });
    expect(rejection(validateCoupon(coupon, context({ items: [line({ onSale: true })] })))).toBe(
      'no_eligible_items',
    );
  });

  it('returns a readable minimum order message', () => {
    const result = validateCoupon(buildCoupon({ minimumOrderInCents: 30000 }), context());
    expect(result.valid ? '' : result.message).toBe('Valor mínimo para este cupom: R$ 300,00.');
  });
});
