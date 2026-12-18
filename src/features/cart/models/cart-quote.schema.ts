import { z } from 'zod';

import { checkoutItemSchema } from '@/features/checkout/models/checkout.schema';

export const cartQuoteRequestSchema = z.object({
  items: z.array(checkoutItemSchema).min(1, 'O carrinho está vazio.').max(50),
  couponCode: z.string().trim().max(30).nullable(),
});
export type CartQuoteRequestInput = z.input<typeof cartQuoteRequestSchema>;
export type CartQuoteRequest = z.infer<typeof cartQuoteRequestSchema>;

const money = z.number().int().nonnegative();
export const cartQuoteSchema = z.object({
  items: z
    .array(
      z.object({
        id: z.string().min(1),
        productId: z.string().min(1),
        variantId: z.string().nullable(),
        slug: z.string(),
        sku: z.string(),
        name: z.string().min(1),
        variantName: z.string().nullable(),
        brandName: z.string(),
        imageUrl: z.string().nullable(),
        categoryId: z.string(),
        manufacturerId: z.string(),
        unitPriceInCents: money,
        lineTotalInCents: money,
        compareAtPriceInCents: money.nullable(),
        quantity: z.number().int().positive(),
        maxQuantity: z.number().int().nonnegative(),
        addedAt: z.string(),
      }),
    )
    .min(1),
  totals: z.object({
    itemsCount: z.number().int().positive(),
    subtotalInCents: money,
    discountInCents: money,
    shippingInCents: money,
    paymentDiscountInCents: money,
    totalInCents: money,
  }),
  couponValidation: z
    .discriminatedUnion('valid', [
      z.object({
        valid: z.literal(true),
        discountInCents: money,
        freeShipping: z.boolean(),
        eligibleSubtotalInCents: money,
      }),
      z.object({ valid: z.literal(false), message: z.string().min(1) }),
    ])
    .nullable(),
});
export type CartQuote = z.infer<typeof cartQuoteSchema>;
