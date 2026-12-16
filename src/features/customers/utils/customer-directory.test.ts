import type { Customer, CustomerContact } from '../models/customer.schema';
import { buildCustomerDirectory, countCustomers } from './customer-directory';

function account(overrides: Partial<Customer> & Pick<Customer, 'id' | 'email'>): Customer {
  return {
    name: 'Conta Teste',
    phone: null,
    cpf: null,
    role: 'customer',
    partnerId: null,
    communicationPreferences: { email: false, whatsapp: false },
    createdAt: '2026-11-01T10:00:00Z',
    ...overrides,
  };
}

function contact(
  overrides: Partial<CustomerContact> & Pick<CustomerContact, 'id' | 'cpf' | 'email'>,
): CustomerContact {
  return {
    name: 'Contato Teste',
    phone: '47999991234',
    customerId: null,
    whatsAppOrdersCount: 1,
    lastWhatsAppOrderAt: '2026-12-01T10:00:00Z',
    createdAt: '2026-12-01T10:00:00Z',
    ...overrides,
  };
}

describe('buildCustomerDirectory', () => {
  it('merges the contacts of an account, linked by order or by e-mail', () => {
    const directory = buildCustomerDirectory(
      [account({ id: 'account-1', email: 'Maria@Email.com', createdAt: '2026-12-05T10:00:00Z' })],
      [
        contact({
          id: 'contact-1',
          cpf: '52998224725',
          email: 'outro@email.com',
          customerId: 'account-1',
          whatsAppOrdersCount: 2,
          lastWhatsAppOrderAt: '2026-12-10T10:00:00Z',
          createdAt: '2026-12-02T10:00:00Z',
        }),
        contact({
          id: 'contact-2',
          cpf: '11144477735',
          email: 'maria@EMAIL.com',
          phone: '4733334444',
          lastWhatsAppOrderAt: '2026-12-12T10:00:00Z',
        }),
      ],
    );

    expect(directory).toEqual([
      {
        id: 'account-1',
        name: 'Conta Teste',
        email: 'Maria@Email.com',
        phone: '4733334444',
        cpf: '11144477735',
        accountId: 'account-1',
        role: 'customer',
        whatsAppOrdersCount: 3,
        lastWhatsAppOrderAt: '2026-12-12T10:00:00Z',
        createdAt: '2026-12-01T10:00:00Z',
      },
    ]);
  });

  it('keeps the account own phone and CPF over the contact ones', () => {
    const [entry] = buildCustomerDirectory(
      [
        account({
          id: 'account-1',
          email: 'a@email.com',
          phone: '11999990000',
          cpf: '52998224725',
        }),
      ],
      [contact({ id: 'contact-1', cpf: '11144477735', email: 'a@email.com' })],
    );
    expect(entry).toMatchObject({ phone: '11999990000', cpf: '52998224725' });
  });

  it('lists contacts without an account on their own, most recent first', () => {
    const directory = buildCustomerDirectory(
      [account({ id: 'account-1', email: 'a@email.com', createdAt: '2026-11-01T10:00:00Z' })],
      [
        contact({ id: 'contact-1', cpf: '52998224725', email: 'b@email.com' }),
        contact({
          id: 'contact-2',
          cpf: '11144477735',
          email: 'c@email.com',
          // Linked to an account that is no longer listed.
          customerId: 'deleted-account',
          lastWhatsAppOrderAt: '2026-12-09T10:00:00Z',
        }),
      ],
    );

    expect(directory.map((entry) => [entry.id, entry.accountId, entry.role])).toEqual([
      ['contact-2', null, null],
      ['contact-1', null, null],
      ['account-1', 'account-1', 'customer'],
    ]);
  });

  it('does not attach a contact linked to one account to another with the same e-mail', () => {
    const directory = buildCustomerDirectory(
      [
        account({ id: 'account-1', email: 'a@email.com' }),
        account({ id: 'account-2', email: 'b@email.com' }),
      ],
      [
        contact({
          id: 'contact-1',
          cpf: '52998224725',
          email: 'b@email.com',
          customerId: 'account-1',
        }),
      ],
    );

    const counts = Object.fromEntries(
      directory.map((entry) => [entry.id, entry.whatsAppOrdersCount]),
    );
    expect(counts).toEqual({ 'account-1': 1, 'account-2': 0 });
  });

  it('returns an empty list without accounts or contacts', () => {
    expect(buildCustomerDirectory([], [])).toEqual([]);
  });
});

describe('countCustomers', () => {
  it('counts customer accounts and WhatsApp-only contacts, not staff or partners', () => {
    const directory = buildCustomerDirectory(
      [
        account({ id: 'customer', email: 'c@email.com' }),
        account({ id: 'admin', email: 'admin@email.com', role: 'admin' }),
        account({ id: 'partner', email: 'p@email.com', role: 'partner' }),
      ],
      [contact({ id: 'contact-1', cpf: '52998224725', email: 'v@email.com' })],
    );
    expect(countCustomers(directory)).toBe(2);
  });
});
