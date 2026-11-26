import type { Session, User } from '@supabase/supabase-js';
import { z } from 'zod';

import type { AuthSession } from '@/features/auth/models/auth.schema';
import {
  addressSchema,
  customerSchema,
  type Address,
  type AddressInput,
  type Customer,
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

export function toCustomer({ user, profile, roles, partnerId }: AccountRows): Customer {
  const metadata = userMetadataSchema.parse(user.user_metadata);
  const email = user.email ?? '';
  return customerSchema.parse({
    id: user.id,
    name: profile.full_name ?? metadata.full_name ?? fallbackName(email),
    email,
    phone: profile.phone ?? metadata.phone ?? null,
    // The profiles table has no document column yet (see docs/SUPABASE_INTEGRATION.md).
    cpf: null,
    role: toUserRole(roles, partnerId),
    partnerId,
    communicationPreferences: metadata.communication_preferences ?? {
      email: false,
      whatsapp: false,
    },
    createdAt: profile.created_at,
  });
}

export function toAuthSession(session: Session, customer: Customer): AuthSession {
  const expiresAtInSeconds = session.expires_at ?? Math.floor(Date.now() / 1000) + session.expires_in;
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
