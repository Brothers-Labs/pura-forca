import { z } from 'zod';

export const stockAlertRequestSchema = z.object({
  productId: z.string().min(1),
  variantId: z.string().min(1).nullable(),
  email: z
    .string()
    .trim()
    .pipe(z.email('Informe um e-mail válido.'))
    .transform((value) => value.toLowerCase()),
});
export type StockAlertRequest = z.infer<typeof stockAlertRequestSchema>;
export type StockAlertRequestInput = z.input<typeof stockAlertRequestSchema>;

/** Stored by the mock backend; the real one also records consent and notification status. */
export const stockAlertSchema = stockAlertRequestSchema.extend({
  createdAt: z.iso.datetime({ offset: true }),
});
export type StockAlert = z.infer<typeof stockAlertSchema>;
