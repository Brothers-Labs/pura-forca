import { z } from 'zod';

import { isoDateTimeSchema, moneyInCentsSchema } from '@/shared/models/common.schema';

import { checkoutItemSchema, whatsAppIdentificationFormSchema } from './checkout.schema';

/**
 * Lifecycle of an order sent through WhatsApp. It is a sales lead until the team closes the
 * deal in the conversation: it never charges the customer, and its stock is deducted only when
 * it is converted. Open orders idle for too long expire (see whatsapp-order-lifecycle.ts).
 */
export const whatsAppOrderStatusSchema = z.enum([
  'awaiting_contact',
  'in_negotiation',
  'converted',
  'lost',
  'expired',
]);
export type WhatsAppOrderStatus = z.infer<typeof whatsAppOrderStatusSchema>;

export const whatsAppOrderItemSchema = z.object({
  productId: z.string().min(1),
  variantId: z.string().nullable(),
  sku: z.string().min(1),
  name: z.string().min(1),
  variantName: z.string().nullable(),
  unitPriceInCents: moneyInCentsSchema,
  quantity: z.number().int().positive(),
  totalInCents: moneyInCentsSchema,
});
export type WhatsAppOrderItem = z.infer<typeof whatsAppOrderItemSchema>;

export const whatsAppMessageContextSchema = z.object({
  storeName: z.string().min(1),
  greeting: z.string().nullable(),
  phoneNumber: z.string().regex(/^\d{10,15}$/),
});

export const whatsAppOrderSchema = z.object({
  id: z.string().min(1),
  number: z.string().regex(/^WA-\d+$/),
  channelId: z.string().min(1),
  customerId: z.string().nullable(),
  /** Server-snapshotted destination and greeting. Missing only on legacy orders, never sent. */
  messageContext: whatsAppMessageContextSchema.nullish(),
  customer: whatsAppIdentificationFormSchema,
  items: z.array(whatsAppOrderItemSchema).min(1),
  coupon: z.object({ code: z.string().min(1), discountInCents: moneyInCentsSchema }).nullable(),
  totals: z.object({
    subtotalInCents: moneyInCentsSchema,
    discountInCents: moneyInCentsSchema,
    /** Shipping and the channel discount are agreed in the conversation, so they stay out. */
    estimatedTotalInCents: moneyInCentsSchema,
  }),
  status: whatsAppOrderStatusSchema,
  createdAt: isoDateTimeSchema,
  updatedAt: isoDateTimeSchema,
});
export type WhatsAppOrder = z.infer<typeof whatsAppOrderSchema>;

/** What the storefront sends; prices and the coupon are re-evaluated by the backend. */
export const whatsAppOrderRequestSchema = z.object({
  customer: whatsAppIdentificationFormSchema,
  channelId: z.string().min(1),
  items: z.array(checkoutItemSchema).min(1, 'O carrinho está vazio.'),
  couponCode: z.string().nullable(),
  idempotencyKey: z.string().min(8),
});
export type WhatsAppOrderRequest = z.infer<typeof whatsAppOrderRequestSchema>;
export type WhatsAppOrderRequestInput = z.input<typeof whatsAppOrderRequestSchema>;
