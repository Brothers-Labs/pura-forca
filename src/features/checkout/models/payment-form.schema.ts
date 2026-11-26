import { z } from 'zod';

import { isValidLuhn } from '@/infrastructure/payments/card-tokenizer';

const cardSchema = z.object({
  holderName: z.string().trim().min(3, 'Informe o nome impresso no cartão.'),
  number: z.string().refine(isValidLuhn, 'Número de cartão inválido.'),
  expiry: z
    .string()
    .regex(/^(0[1-9]|1[0-2])\/\d{2}$/, 'Use o formato MM/AA.')
    .refine((value) => {
      const [month = '0', year = '0'] = value.split('/');
      const expiresAt = new Date(2000 + Number(year), Number(month), 1);
      return expiresAt > new Date();
    }, 'Cartão vencido.'),
  securityCode: z.string().regex(/^\d{3,4}$/, 'Código de segurança inválido.'),
});
export type CardForm = z.infer<typeof cardSchema>;

export const paymentFormSchema = z.discriminatedUnion('method', [
  z.object({ method: z.literal('pix') }),
  z.object({ method: z.literal('boleto') }),
  z.object({
    method: z.literal('credit_card'),
    installments: z.number().int().min(1),
    card: cardSchema,
  }),
  z.object({ method: z.literal('debit_card'), card: cardSchema }),
]);
export type PaymentForm = z.infer<typeof paymentFormSchema>;

export function formatCardNumber(value: string): string {
  return value
    .replace(/\D/g, '')
    .slice(0, 19)
    .replace(/(\d{4})(?=\d)/g, '$1 ');
}

export function formatCardExpiry(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 4);
  return digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits;
}
