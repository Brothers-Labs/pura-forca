import type { Session, User } from '@supabase/supabase-js';

import type { AddressInput } from '@/features/customers/models/customer.schema';
import type { Tables } from '@/shared/types/database.types';

import {
  toAddress,
  toAddressRow,
  toAuthSession,
  toCustomer,
  toCustomerAccount,
  toCustomerContact,
  toUserRole,
  type AccountRows,
  type CustomerAccountRow,
} from './account.mapper';

const timestamp = '2026-11-26T12:00:00.123456+00:00';

function buildUser(overrides: Partial<User> = {}): User {
  return {
    id: 'user-1',
    email: 'maria@example.com',
    aud: 'authenticated',
    app_metadata: {},
    user_metadata: {},
    created_at: timestamp,
    ...overrides,
  };
}

function account(overrides: Partial<AccountRows> = {}): AccountRows {
  return {
    user: buildUser(),
    profile: { full_name: 'Maria Souza', phone: '11999990000', created_at: timestamp },
    roles: ['customer'],
    partnerId: null,
    ...overrides,
  };
}

describe('toUserRole', () => {
  it('prefers the highest privilege', () => {
    expect(toUserRole(['customer', 'admin'], null)).toBe('admin');
    expect(toUserRole(['customer', 'partner'], null)).toBe('partner');
  });

  it('treats an active partner membership as partner', () => {
    expect(toUserRole(['customer'], 'partner-1')).toBe('partner');
  });

  it('does not elevate operators to admin', () => {
    expect(toUserRole(['operator'], null)).toBe('customer');
  });
});

describe('toCustomer', () => {
  it('maps profile, roles and partner membership', () => {
    expect(toCustomer(account({ roles: ['partner'], partnerId: 'partner-1' }))).toEqual({
      id: 'user-1',
      name: 'Maria Souza',
      email: 'maria@example.com',
      phone: '11999990000',
      cpf: null,
      role: 'partner',
      partnerId: 'partner-1',
      communicationPreferences: { email: false, whatsapp: false },
      createdAt: timestamp,
    });
  });

  it('falls back to the registration metadata while the profile is empty', () => {
    const customer = toCustomer(
      account({
        user: buildUser({
          user_metadata: {
            full_name: 'Maria Souza',
            phone: '11988887777',
            communication_preferences: { email: true, whatsapp: false },
          },
        }),
        profile: { full_name: null, phone: null, created_at: timestamp },
      }),
    );

    expect(customer.name).toBe('Maria Souza');
    expect(customer.phone).toBe('11988887777');
    expect(customer.communicationPreferences).toEqual({ email: true, whatsapp: false });
  });

  it('ignores malformed metadata instead of failing', () => {
    const customer = toCustomer(
      account({
        user: buildUser({ user_metadata: { communication_preferences: 'yes', full_name: 7 } }),
        profile: { full_name: null, phone: null, created_at: timestamp },
      }),
    );

    expect(customer.name).toBe('maria');
    expect(customer.communicationPreferences).toEqual({ email: false, whatsapp: false });
  });
});

describe('toAuthSession', () => {
  it('converts the expiry from epoch seconds', () => {
    const session = {
      access_token: 'access',
      refresh_token: 'refresh',
      expires_in: 3600,
      expires_at: 1_790_000_000,
      token_type: 'bearer',
      user: buildUser(),
    } satisfies Session;

    const result = toAuthSession(session, toCustomer(account()));

    expect(result.accessToken).toBe('access');
    expect(result.expiresAt).toBe(new Date(1_790_000_000 * 1000).toISOString());
  });
});

describe('address mapping', () => {
  const input: AddressInput = {
    label: 'Casa',
    recipientName: 'Maria Souza',
    postalCode: '01310100',
    street: 'Avenida Paulista',
    number: '1000',
    complement: null,
    neighborhood: 'Bela Vista',
    city: 'São Paulo',
    state: 'SP',
    isDefault: true,
  };

  it('round-trips through the database row', () => {
    const row: Tables<'addresses'> = {
      ...toAddressRow(input, 'user-1'),
      id: 'address-1',
      complement: null,
      country: 'BR',
      label: 'Casa',
      is_default: true,
      created_at: timestamp,
      updated_at: timestamp,
    };

    expect(toAddress(row)).toEqual({ ...input, id: 'address-1', customerId: 'user-1' });
  });

  it('rejects a row with an invalid state', () => {
    const row: Tables<'addresses'> = {
      ...toAddressRow(input, 'user-1'),
      id: 'address-1',
      complement: null,
      country: 'BR',
      label: 'Casa',
      is_default: true,
      state: 'XX',
      created_at: timestamp,
      updated_at: timestamp,
    };

    expect(() => toAddress(row)).toThrow();
  });
});

describe('toCustomerAccount', () => {
  function accountRow(overrides: Partial<CustomerAccountRow> = {}): CustomerAccountRow {
    return {
      id: 'user-1',
      email: 'maria@example.com',
      full_name: 'Maria Souza',
      phone: '11999990000',
      roles: ['customer'],
      partner_id: null,
      user_metadata: {},
      created_at: timestamp,
      ...overrides,
    };
  }

  it('maps an account listed to admins like the signed-in user', () => {
    expect(toCustomerAccount(accountRow({ roles: ['admin', 'customer'] }))).toEqual({
      id: 'user-1',
      name: 'Maria Souza',
      email: 'maria@example.com',
      phone: '11999990000',
      cpf: null,
      role: 'admin',
      partnerId: null,
      communicationPreferences: { email: false, whatsapp: false },
      createdAt: timestamp,
    });
  });

  it('falls back to the registration metadata and the e-mail for an empty profile', () => {
    const withMetadata = toCustomerAccount(
      accountRow({
        full_name: null,
        phone: null,
        user_metadata: { full_name: 'Maria Souza', phone: '11988887777' },
      }),
    );
    expect(withMetadata).toMatchObject({ name: 'Maria Souza', phone: '11988887777' });

    const withoutName = toCustomerAccount(accountRow({ full_name: null, user_metadata: null }));
    expect(withoutName.name).toBe('maria');
  });
});

describe('toCustomerContact', () => {
  it('normalizes absent contact fields from a partial identity', () => {
    const row: Tables<'customer_contacts'> = {
      id: 'contact-1',
      name: null,
      email: null,
      phone: null,
      cpf: null,
      customer_id: 'user-1',
      whatsapp_orders_count: 1,
      last_whatsapp_order_at: timestamp,
      created_at: timestamp,
      updated_at: timestamp,
    };
    expect(toCustomerContact(row)).toMatchObject({ name: '', email: '', phone: '', cpf: null });
  });

  it('maps a contact registered by WhatsApp orders', () => {
    const row: Tables<'customer_contacts'> = {
      id: 'contact-1',
      cpf: '52998224725',
      name: 'Maria Silva',
      email: 'maria@email.com',
      phone: '47999991234',
      customer_id: null,
      whatsapp_orders_count: 2,
      last_whatsapp_order_at: timestamp,
      created_at: timestamp,
      updated_at: timestamp,
    };
    expect(toCustomerContact(row)).toEqual({
      id: 'contact-1',
      name: 'Maria Silva',
      email: 'maria@email.com',
      phone: '47999991234',
      cpf: '52998224725',
      customerId: null,
      whatsAppOrdersCount: 2,
      lastWhatsAppOrderAt: timestamp,
      createdAt: timestamp,
    });
  });
});
