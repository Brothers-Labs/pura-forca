import type { Session, User } from '@supabase/supabase-js';
import { z } from 'zod';

import type { AuthSession } from '@/features/auth/models/auth.schema';
import {
  addressSchema,
  customerContactSchema,
  customerSchema,
  type Address,
  type AddressInput,
  type Customer,
  type CustomerContact,
  type UserRole,
} from '@/features/customers/models/customer.schema';
import type { Tables, TablesInsert } from '@/shared/types/database.types';

/**
 * Self-service data kept in auth user metadata. It travels inside the JWT, so it must stay
 * non-sensitive: documents such as CPF never go here.
 */
export const userMetadataSchema = z
  .object({
    full_name: z.string().trim().min(3).optional().catch(undefined),
    phone: z.string().optional().catch(undefined),
    communication_preferences: z
      .object({ email: z.boolean(), whatsapp: z.boolean() })
      .optional()
      .catch(undefined),
  })
  .catch({});
export type UserMetadata = z.infer<typeof userMetadataSchema>;

export interface AccountRows {
  readonly user: User;
  readonly profile: Pick<Tables<'profiles'>, 'full_name' | 'phone' | 'created_at'>;
  readonly roles: readonly string[];
  readonly partnerId: string | null;
}

/** Highest privilege wins. "operator" has no storefront area yet and is treated as customer. */
export function toUserRole(roles: readonly string[], partnerId: string | null): UserRole {
  if (roles.includes('admin')) return 'admin';
  if (roles.includes('partner') || partnerId !== null) return 'partner';
  return 'customer';
}

function fallbackName(email: string): string {
  const localPart = email.split('@')[0] ?? '';
  return localPart.length >= 3 ? localPart : 'Cliente';
}

interface AccountFields {
  readonly id: string;
  readonly email: string | null;
  readonly fullName: string | null;
  readonly phone: string | null;
  readonly roles: readonly string[];
  readonly partnerId: string | null;
  readonly userMetadata: unknown;
  readonly createdAt: string;
}

/** The profile wins over the registration metadata, which fills it until the first login. */
function buildCustomer(fields: AccountFields): Customer {
  const metadata = userMetadataSchema.parse(fields.userMetadata);
  const email = fields.email ?? '';
  return customerSchema.parse({
    id: fields.id,
    name: fields.fullName ?? metadata.full_name ?? fallbackName(email),
    email,
    phone: fields.phone ?? metadata.phone ?? null,
    // The profiles table has no document column yet (see docs/SUPABASE_INTEGRATION.md).
    cpf: null,
    role: toUserRole(fields.roles, fields.partnerId),
    partnerId: fields.partnerId,
    communicationPreferences: metadata.communication_preferences ?? {
      email: false,
      whatsapp: false,
    },
    createdAt: fields.createdAt,
  });
}

export function toCustomer({ user, profile, roles, partnerId }: AccountRows): Customer {
  return buildCustomer({
    id: user.id,
    email: user.email ?? null,
    fullName: profile.full_name,
    phone: profile.phone,
    roles,
    partnerId,
    userMetadata: user.user_metadata,
    createdAt: profile.created_at,
  });
}

/**
 * Row of `list_customer_accounts`. The generated types mark every column as required, but a
 * profile may have no name or phone yet and an account no partner, so those come back null.
 */
const customerAccountRowSchema = z.object({
  id: z.string(),
  email: z.string().nullable(),
  full_name: z.string().nullable(),
  phone: z.string().nullable(),
  roles: z.array(z.string()).nullable(),
  partner_id: z.string().nullable(),
  user_metadata: z.unknown(),
  created_at: z.string(),
});
export type CustomerAccountRow = z.infer<typeof customerAccountRowSchema>;

/** An account as listed to admins, with the same name and role rules as the signed-in user. */
export function toCustomerAccount(value: CustomerAccountRow): Customer {
  const row = customerAccountRowSchema.parse(value);
  return buildCustomer({
    id: row.id,
    email: row.email,
    fullName: row.full_name,
    phone: row.phone,
    roles: row.roles ?? [],
    partnerId: row.partner_id,
    userMetadata: row.user_metadata,
    createdAt: row.created_at,
  });
}

export function toCustomerContact(row: Tables<'customer_contacts'>): CustomerContact {
  return customerContactSchema.parse({
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone,
    cpf: row.cpf,
    customerId: row.customer_id,
    whatsAppOrdersCount: row.whatsapp_orders_count,
    lastWhatsAppOrderAt: row.last_whatsapp_order_at,
    createdAt: row.created_at,
  });
}

export function toAuthSession(session: Session, customer: Customer): AuthSession {
  const expiresAtInSeconds =
    session.expires_at ?? Math.floor(Date.now() / 1000) + session.expires_in;
  return {
    user: customer,
    accessToken: session.access_token,
    expiresAt: new Date(expiresAtInSeconds * 1000).toISOString(),
  };
}

export function toAddress(row: Tables<'addresses'>): Address {
  return addressSchema.parse({
    id: row.id,
    customerId: row.user_id,
    label: row.label,
    recipientName: row.recipient_name,
    postalCode: row.postal_code,
    street: row.street,
    number: row.number,
    complement: row.complement,
    neighborhood: row.neighborhood,
    city: row.city,
    state: row.state,
    isDefault: row.is_default,
  });
}

export function toAddressRow(input: AddressInput, userId: string): TablesInsert<'addresses'> {
  return {
    user_id: userId,
    label: input.label,
    recipient_name: input.recipientName,
    postal_code: input.postalCode,
    street: input.street,
    number: input.number,
    complement: input.complement,
    neighborhood: input.neighborhood,
    city: input.city,
    state: input.state,
    is_default: input.isDefault,
  };
}
