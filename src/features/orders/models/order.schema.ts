import { z } from 'zod';

import { addressSchema } from '@/features/customers/models/customer.schema';
import { paymentSchema } from '@/features/payments/models/payment.schema';
import { shippingOptionSchema } from '@/features/shipping/models/shipping.schema';
import { isoDateTimeSchema, moneyInCentsSchema } from '@/shared/models/common.schema';

export const orderStatusSchema = z.enum([
  'awaiting_payment',
  'payment_approved',
  'in_separation',
  'shipped',
  'delivered',
  'cancelled',
  'refunded',
]);
export type OrderStatus = z.infer<typeof orderStatusSchema>;

export const orderItemSchema = z.object({
  id: z.string().min(1),
  productId: z.string().min(1),
  variantId: z.string().nullable(),
  sku: z.string().min(1),
  name: z.string().min(1),
  variantName: z.string().nullable(),
  imageUrl: z.string().nullable(),
  unitPriceInCents: moneyInCentsSchema,
  quantity: z.number().int().positive(),
  totalInCents: moneyInCentsSchema,
});
export type OrderItem = z.infer<typeof orderItemSchema>;

export const orderTotalsSchema = z.object({
  subtotalInCents: moneyInCentsSchema,
  discountInCents: moneyInCentsSchema,
  shippingInCents: moneyInCentsSchema,
  paymentDiscountInCents: moneyInCentsSchema,
  totalInCents: moneyInCentsSchema,
});
export type OrderTotals = z.infer<typeof orderTotalsSchema>;

export const orderShippingAddressSchema = addressSchema.omit({
  id: true,
  customerId: true,
  isDefault: true,
  label: true,
});
export type OrderShippingAddress = z.infer<typeof orderShippingAddressSchema>;

export const orderSchema = z.object({
  id: z.string().min(1),
  number: z.string().min(1),
  customerId: z.string().nullable(),
  customer: z.object({
    name: z.string().min(1),
    email: z.email(),
    phone: z.string().min(1),
  }),
  status: orderStatusSchema,
  items: z.array(orderItemSchema).min(1),
  totals: orderTotalsSchema,
  coupon: z.object({ code: z.string(), discountInCents: moneyInCentsSchema }).nullable(),
  shipping: z.object({
    option: shippingOptionSchema,
    address: orderShippingAddressSchema,
    trackingCode: z.string().nullable(),
  }),
  payment: paymentSchema,
  partnerId: z.string().nullable(),
  statusHistory: z.array(
    z.object({
      status: orderStatusSchema,
      occurredAt: isoDateTimeSchema,
      note: z.string().nullable(),
    }),
  ),
  isDemonstration: z.boolean(),
  createdAt: isoDateTimeSchema,
  updatedAt: isoDateTimeSchema,
});
export type Order = z.infer<typeof orderSchema>;
