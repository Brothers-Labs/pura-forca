import { z } from 'zod';

import { isoDateTimeSchema, moneyInCentsSchema } from '@/shared/models/common.schema';

export const couponTypeSchema = z.enum(['percentage', 'fixed_amount', 'free_shipping']);
export type CouponType = z.infer<typeof couponTypeSchema>;

export const couponOriginSchema = z.enum([
  'store',
  'first_purchase',
  'gym',
  'influencer',
  'personal_trainer',
  'campaign',
]);
export type CouponOrigin = z.infer<typeof couponOriginSchema>;

/** Where a purchase is placed: the regular site checkout or the WhatsApp sales channel. */
export const salesChannelSchema = z.enum(['site', 'whatsapp']);
export type SalesChannel = z.infer<typeof salesChannelSchema>;

export const couponSalesChannelSchema = z.enum(['all', ...salesChannelSchema.options]);
export type CouponSalesChannel = z.infer<typeof couponSalesChannelSchema>;

export const couponSchema = z.object({
  id: z.string().min(1),
  code: z
    .string()
    .min(3)
    .max(30)
    .regex(/^[A-Z0-9_-]+$/),
  description: z.string().min(1),
  type: couponTypeSchema,
  origin: couponOriginSchema,
  discount: z.object({
    percentage: z.number().int().min(1).max(100).nullable(),
    fixedAmountInCents: moneyInCentsSchema.nullable(),
  }),
  minimumOrderInCents: moneyInCentsSchema.nullable(),
  maximumDiscountInCents: moneyInCentsSchema.nullable(),
  usageLimit: z.number().int().positive().nullable(),
  usageCount: z.number().int().min(0),
  usageLimitPerCustomer: z.number().int().positive().nullable(),
  firstPurchaseOnly: z.boolean(),
  partnerId: z.string().nullable(),
  campaignName: z.string().nullable(),
  eligibleCategoryIds: z.array(z.string()),
  eligibleProductIds: z.array(z.string()),
  eligibleManufacturerIds: z.array(z.string()),
  /** When false, items already on sale are excluded from the discount base. */
  combinableWithPromotions: z.boolean(),
  stackable: z.boolean(),
  /** Coupons created before channels existed apply everywhere, hence the default. */
  salesChannel: couponSalesChannelSchema.default('all'),
  active: z.boolean(),
  startsAt: isoDateTimeSchema.nullable(),
  expiresAt: isoDateTimeSchema.nullable(),
});
export type Coupon = z.infer<typeof couponSchema>;

export const couponRejectionReasonSchema = z.enum([
  'not_found',
  'inactive',
  'not_started',
  'expired',
  'usage_limit_reached',
  'customer_limit_reached',
  'first_purchase_only',
  'minimum_order_not_reached',
  'no_eligible_items',
  'sales_channel_not_allowed',
]);
export type CouponRejectionReason = z.infer<typeof couponRejectionReasonSchema>;

export type CouponValidation =
  | {
      readonly valid: true;
      readonly coupon: Coupon;
      readonly discountInCents: number;
      readonly freeShipping: boolean;
      readonly eligibleSubtotalInCents: number;
    }
  | {
      readonly valid: false;
      readonly reason: CouponRejectionReason;
      readonly message: string;
    };
