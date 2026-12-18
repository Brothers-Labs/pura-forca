import { z } from 'zod';

import { brazilianStateSchema, isoDateTimeSchema } from '@/shared/models/common.schema';
import { isValidCpf } from '@/shared/utils/document';

export const userRoleSchema = z.enum(['customer', 'partner', 'admin']);
export type UserRole = z.infer<typeof userRoleSchema>;

export const phoneSchema = z
  .string()
  .trim()
  .transform((value) => value.replace(/\D/g, ''))
  .pipe(z.string().regex(/^\d{10,11}$/, 'Informe um telefone com DDD.'));

export const cpfSchema = z
  .string()
  .trim()
  .transform((value) => value.replace(/\D/g, ''))
  .refine(isValidCpf, 'Informe um CPF válido.');

/** A CPF the customer may leave blank: blank becomes null, a typed one must be valid. */
export const optionalCpfSchema = z
  .string()
  .nullable()
  .transform((value) => value?.trim() ?? '')
  .refine((value) => value === '' || isValidCpf(value.replace(/\D/g, '')), 'Informe um CPF válido.')
  .transform((value) => (value === '' ? null : value.replace(/\D/g, '')));

/** Blank optional contact fields stay empty; nonempty input must satisfy its usual validation. */
export function optionalContactField(schema: z.ZodType<string, string>) {
  return z
    .string()
    .nullish()
    .transform((value) => value?.trim() ?? '')
    .pipe(z.union([z.literal(''), schema]));
}

export const customerSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(3),
  email: z.email(),
  phone: z.string().nullable(),
  cpf: z.string().nullable(),
  role: userRoleSchema,
  partnerId: z.string().nullable(),
  communicationPreferences: z.object({
    email: z.boolean(),
    whatsapp: z.boolean(),
  }),
  createdAt: isoDateTimeSchema,
});
export type Customer = z.infer<typeof customerSchema>;

/**
 * Someone who placed a WhatsApp order, keyed by CPF or, without one, by e-mail, with the latest
 * contact details informed. Not an account: a visitor never signs up to order through WhatsApp.
 */
export const customerContactSchema = z.object({
  id: z.string().min(1),
  name: optionalContactField(z.string().min(1)),
  email: optionalContactField(z.email()),
  phone: optionalContactField(z.string().regex(/^\d{10,11}$/)),
  cpf: z
    .string()
    .regex(/^\d{11}$/)
    .nullable(),
  /** The account that last ordered as this contact while signed in, if any. */
  customerId: z.string().nullable(),
  whatsAppOrdersCount: z.number().int().min(0),
  lastWhatsAppOrderAt: isoDateTimeSchema.nullable(),
  createdAt: isoDateTimeSchema,
});
export type CustomerContact = z.infer<typeof customerContactSchema>;

export const addressSchema = z.object({
  id: z.string().min(1),
  customerId: z.string().min(1),
  label: z.string().min(1),
  recipientName: z.string().min(3),
  postalCode: z.string().regex(/^\d{8}$/),
  street: z.string().min(2),
  number: z.string().min(1),
  complement: z.string().nullable(),
  neighborhood: z.string().min(2),
  city: z.string().min(2),
  state: brazilianStateSchema,
  isDefault: z.boolean(),
});
export type Address = z.infer<typeof addressSchema>;

export const addressInputSchema = addressSchema.omit({ id: true, customerId: true });
export type AddressInput = z.infer<typeof addressInputSchema>;

export const customerProfileUpdateSchema = z.object({
  name: z.string().trim().min(3, 'Informe o nome completo.'),
  phone: phoneSchema,
  cpf: cpfSchema.nullable(),
  communicationPreferences: z.object({ email: z.boolean(), whatsapp: z.boolean() }),
});
export type CustomerProfileUpdate = z.infer<typeof customerProfileUpdateSchema>;
