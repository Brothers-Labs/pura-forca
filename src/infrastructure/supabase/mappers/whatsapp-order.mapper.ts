import { z } from 'zod';

import { AppError } from '@/core/errors/app-error';
import {
  whatsAppOrderSchema,
  whatsAppOrderStatusSchema,
  type WhatsAppOrder,
} from '@/features/checkout/models/whatsapp-order.schema';

/**
 * Row returned by the whatsapp_orders functions (private.whatsapp_order_json) and by
 * `WHATSAPP_ORDER_SELECT`. Parsed defensively because RPC results are untyped JSON.
 */
const whatsAppOrderItemRowSchema = z.object({
  position: z.number().int(),
  product_id: z.string(),
  variant_id: z.string().nullable(),
  sku: z.string(),
  product_name: z.string(),
  variant_name: z.string().nullable(),
  unit_price_cents: z.number().int(),
  quantity: z.number().int(),
  total_cents: z.number().int(),
});

export const whatsAppOrderRowSchema = z.object({
  id: z.string(),
  order_number: z.number().int(),
  channel_id: z.string(),
  customer_id: z.string().nullable(),
  message_context: z
    .object({
      store_name: z.string(),
      greeting: z.string().nullable(),
      phone_number: z.string(),
    })
    .nullish(),
  customer_name: z.string().nullable(),
  customer_email: z.string().nullable(),
  customer_phone: z.string().nullable(),
  customer_cpf: z.string().nullable(),
  coupon_code: z.string().nullable(),
  subtotal_cents: z.number().int(),
  discount_cents: z.number().int(),
  estimated_total_cents: z.number().int(),
  status: whatsAppOrderStatusSchema,
  created_at: z.string(),
  updated_at: z.string(),
  whatsapp_order_items: z.array(whatsAppOrderItemRowSchema),
});
export type WhatsAppOrderRow = z.infer<typeof whatsAppOrderRowSchema>;

/** Selection matching WhatsAppOrderRow; keep both in sync. */
export const WHATSAPP_ORDER_SELECT = '*, whatsapp_order_items(*)';

export function toWhatsAppOrder(value: unknown): WhatsAppOrder {
  const row = whatsAppOrderRowSchema.safeParse(value);
  if (!row.success) {
    throw new AppError('INVALID_RESPONSE', undefined, { details: { issues: row.error.issues } });
  }
  const order = whatsAppOrderSchema.safeParse({
    id: row.data.id,
    number: `WA-${row.data.order_number}`,
    channelId: row.data.channel_id,
    customerId: row.data.customer_id,
    messageContext: row.data.message_context
      ? {
          storeName: row.data.message_context.store_name,
          greeting: row.data.message_context.greeting,
          phoneNumber: row.data.message_context.phone_number,
        }
      : null,
    customer: {
      name: row.data.customer_name,
      email: row.data.customer_email,
      phone: row.data.customer_phone,
      cpf: row.data.customer_cpf,
    },
    items: [...row.data.whatsapp_order_items]
      .sort((a, b) => a.position - b.position)
      .map((item) => ({
        productId: item.product_id,
        variantId: item.variant_id,
        sku: item.sku,
        name: item.product_name,
        variantName: item.variant_name,
        unitPriceInCents: item.unit_price_cents,
        quantity: item.quantity,
        totalInCents: item.total_cents,
      })),
    coupon: row.data.coupon_code
      ? { code: row.data.coupon_code, discountInCents: row.data.discount_cents }
      : null,
    totals: {
      subtotalInCents: row.data.subtotal_cents,
      discountInCents: row.data.discount_cents,
      estimatedTotalInCents: row.data.estimated_total_cents,
    },
    status: row.data.status,
    createdAt: row.data.created_at,
    updatedAt: row.data.updated_at,
  });
  if (!order.success) {
    throw new AppError('INVALID_RESPONSE', undefined, { details: { issues: order.error.issues } });
  }
  return order.data;
}
