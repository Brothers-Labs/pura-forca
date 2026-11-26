import { z } from 'zod';

import { isoDateTimeSchema, moneyInCentsSchema } from '@/shared/models/common.schema';

export const paymentMethodTypeSchema = z.enum(['pix', 'credit_card', 'debit_card', 'boleto']);
export type PaymentMethodType = z.infer<typeof paymentMethodTypeSchema>;

export const paymentMethodSchema = z.object({
  id: z.string().min(1),
  type: paymentMethodTypeSchema,
  label: z.string().min(1),
  description: z.string().min(1),
  enabled: z.boolean(),
  maxInstallments: z.number().int().min(1).max(24),
  discountPercentage: z.number().int().min(0).max(100),
  position: z.number().int().min(1),
});
export type PaymentMethod = z.infer<typeof paymentMethodSchema>;

export const paymentStatusSchema = z.enum([
  'pending',
  'approved',
  'declined',
  'cancelled',
  'refunded',
  'failed',
]);
export type PaymentStatus = z.infer<typeof paymentStatusSchema>;

export const paymentInstructionsSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('pix'),
    copyPasteCode: z.string(),
    expiresAt: isoDateTimeSchema,
    isDemonstration: z.boolean(),
  }),
  z.object({
    type: z.literal('boleto'),
    digitableLine: z.string(),
    dueDate: isoDateTimeSchema,
    isDemonstration: z.boolean(),
  }),
  z.object({ type: z.literal('card'), message: z.string() }),
]);
export type PaymentInstructions = z.infer<typeof paymentInstructionsSchema>;

export const paymentSchema = z.object({
  id: z.string().min(1),
  orderId: z.string().min(1),
  provider: z.string().min(1),
  method: paymentMethodTypeSchema,
  status: paymentStatusSchema,
  amountInCents: moneyInCentsSchema,
  installments: z.number().int().min(1),
  instructions: paymentInstructionsSchema.nullable(),
  failureReason: z.string().nullable(),
  createdAt: isoDateTimeSchema,
  updatedAt: isoDateTimeSchema,
});
export type Payment = z.infer<typeof paymentSchema>;

/**
 * Card data never reaches our domain: the gateway SDK/hosted checkout returns a token.
 * The mock provider receives only a demo scenario selector.
 */
export const cardPaymentDataSchema = z.object({
  token: z.string().min(1),
  holderName: z.string().min(3),
  lastFourDigits: z.string().regex(/^\d{4}$/),
  brand: z.string().min(1),
});
export type CardPaymentData = z.infer<typeof cardPaymentDataSchema>;

export const createPaymentRequestSchema = z.object({
  orderId: z.string().min(1),
  method: paymentMethodTypeSchema,
  amountInCents: moneyInCentsSchema,
  installments: z.number().int().min(1).max(24),
  card: cardPaymentDataSchema.nullable(),
  idempotencyKey: z.string().min(8),
});
export type CreatePaymentRequest = z.infer<typeof createPaymentRequestSchema>;

export type PaymentResult = Payment;

export interface PaymentStatusResult {
  readonly paymentId: string;
  readonly status: PaymentStatus;
  readonly updatedAt: string;
}
