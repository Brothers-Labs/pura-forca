import { z } from 'zod';

import {
  cpfSchema,
  optionalCpfSchema,
  optionalContactField,
  phoneSchema,
} from '@/features/customers/models/customer.schema';
import {
  cardPaymentDataSchema,
  paymentMethodTypeSchema,
} from '@/features/payments/models/payment.schema';
import { postalCodeSchema } from '@/features/shipping/models/shipping.schema';
import { brazilianStateSchema } from '@/shared/models/common.schema';

export const checkoutSteps = [
  'identification',
  'address',
  'shipping',
  'payment',
  'review',
] as const;
export type CheckoutStep = (typeof checkoutSteps)[number];

export const identificationFormSchema = z.object({
  name: z.string().trim().min(3, 'Informe o nome completo.'),
  email: z.email('Informe um e-mail válido.').transform((value) => value.trim().toLowerCase()),
  phone: phoneSchema,
  cpf: cpfSchema,
});
export type IdentificationForm = z.infer<typeof identificationFormSchema>;
export type IdentificationFormInput = z.input<typeof identificationFormSchema>;

/** WhatsApp visitors may leave every contact field blank; supplied details are still validated. */
export const whatsAppIdentificationFormSchema = identificationFormSchema.extend({
  name: optionalContactField(
    identificationFormSchema.shape.name.max(120, 'Informe até 120 caracteres.'),
  ),
  email: optionalContactField(
    z.string().max(254, 'Informe até 254 caracteres.').pipe(identificationFormSchema.shape.email),
  ),
  phone: optionalContactField(phoneSchema),
  cpf: optionalCpfSchema.optional().transform((value) => value ?? null),
});
export type WhatsAppIdentificationForm = z.infer<typeof whatsAppIdentificationFormSchema>;
export type WhatsAppIdentificationFormInput = z.input<typeof whatsAppIdentificationFormSchema>;

export const shippingAddressFormSchema = z.object({
  recipientName: z.string().trim().min(3, 'Informe o nome do destinatário.'),
  postalCode: postalCodeSchema,
  street: z.string().trim().min(2, 'Informe o logradouro.'),
  number: z.string().trim().min(1, 'Informe o número.'),
  complement: z
    .string()
    .trim()
    .transform((value) => (value.length > 0 ? value : null))
    .nullable(),
  neighborhood: z.string().trim().min(2, 'Informe o bairro.'),
  city: z.string().trim().min(2, 'Informe a cidade.'),
  state: brazilianStateSchema,
});
export type ShippingAddressForm = z.infer<typeof shippingAddressFormSchema>;
export type ShippingAddressFormInput = z.input<typeof shippingAddressFormSchema>;

export const checkoutItemSchema = z.object({
  productId: z.string().min(1),
  variantId: z.string().nullable(),
  quantity: z.number().int().positive(),
});

export const checkoutRequestSchema = z.object({
  customer: identificationFormSchema,
  customerId: z.string().nullable(),
  shippingAddress: shippingAddressFormSchema,
  shippingOptionId: z.string().min(1),
  items: z.array(checkoutItemSchema).min(1, 'O carrinho está vazio.'),
  couponCode: z.string().nullable(),
  payment: z.object({
    method: paymentMethodTypeSchema,
    installments: z.number().int().min(1).max(24),
    card: cardPaymentDataSchema.nullable(),
  }),
  partnerReferral: z.string().nullable(),
  idempotencyKey: z.string().min(8),
});
export type CheckoutRequest = z.infer<typeof checkoutRequestSchema>;
export type CheckoutRequestInput = z.input<typeof checkoutRequestSchema>;
