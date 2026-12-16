import type { Customer, CustomerContact, UserRole } from '../models/customer.schema';

/**
 * One person in the admin customer list: a storefront account, a WhatsApp contact, or both
 * when the contact belongs to the account.
 */
export interface CustomerDirectoryEntry {
  /** The account id, or the contact id for someone without an account. */
  readonly id: string;
  readonly name: string;
  readonly email: string;
  readonly phone: string | null;
  readonly cpf: string | null;
  readonly accountId: string | null;
  /** Null for someone known only from WhatsApp orders. */
  readonly role: UserRole | null;
  readonly whatsAppOrdersCount: number;
  readonly lastWhatsAppOrderAt: string | null;
  /** When the person first became known: signup or first WhatsApp order. */
  readonly createdAt: string;
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function latestFirst(a: string | null, b: string | null): number {
  return (b ?? '').localeCompare(a ?? '');
}

function earliest(dates: readonly string[]): string {
  return dates.reduce((first, date) => (date < first ? date : first));
}

/**
 * The contacts of an account: those linked to it by a signed-in order, plus those that used
 * its e-mail as visitors. The e-mail match only groups the admin listing; it never grants the
 * account access to the orders.
 */
function findAccountContacts(
  account: Customer,
  contacts: readonly CustomerContact[],
  accountEmails: ReadonlyMap<string, string>,
): CustomerContact[] {
  return contacts.filter((contact) =>
    contact.customerId === null
      ? accountEmails.get(normalizeEmail(contact.email)) === account.id
      : contact.customerId === account.id,
  );
}

function toAccountEntry(
  account: Customer,
  accountContacts: readonly CustomerContact[],
): CustomerDirectoryEntry {
  const byRecency = [...accountContacts].sort((a, b) =>
    latestFirst(a.lastWhatsAppOrderAt, b.lastWhatsAppOrderAt),
  );
  const latest = byRecency[0];
  return {
    id: account.id,
    name: account.name,
    email: account.email,
    phone: account.phone ?? latest?.phone ?? null,
    cpf: account.cpf ?? latest?.cpf ?? null,
    accountId: account.id,
    role: account.role,
    whatsAppOrdersCount: accountContacts.reduce(
      (total, contact) => total + contact.whatsAppOrdersCount,
      0,
    ),
    lastWhatsAppOrderAt: latest?.lastWhatsAppOrderAt ?? null,
    createdAt: earliest([
      account.createdAt,
      ...accountContacts.map((contact) => contact.createdAt),
    ]),
  };
}

function toContactEntry(contact: CustomerContact): CustomerDirectoryEntry {
  return {
    id: contact.id,
    name: contact.name,
    email: contact.email,
    phone: contact.phone,
    cpf: contact.cpf,
    accountId: null,
    role: null,
    whatsAppOrdersCount: contact.whatsAppOrdersCount,
    lastWhatsAppOrderAt: contact.lastWhatsAppOrderAt,
    createdAt: contact.createdAt,
  };
}

/** Accounts and WhatsApp contacts as one list, most recently active first. */
export function buildCustomerDirectory(
  accounts: readonly Customer[],
  contacts: readonly CustomerContact[],
): CustomerDirectoryEntry[] {
  // Two accounts cannot share an e-mail; the first one wins should a backend ever allow it.
  const accountEmails = new Map<string, string>();
  for (const account of accounts) {
    const email = normalizeEmail(account.email);
    if (!accountEmails.has(email)) accountEmails.set(email, account.id);
  }
  const accountIds = new Set(accounts.map((account) => account.id));

  const accountEntries = accounts.map((account) =>
    toAccountEntry(account, findAccountContacts(account, contacts, accountEmails)),
  );
  const contactEntries = contacts
    .filter((contact) =>
      contact.customerId === null
        ? !accountEmails.has(normalizeEmail(contact.email))
        : !accountIds.has(contact.customerId),
    )
    .map(toContactEntry);

  return [...accountEntries, ...contactEntries].sort((a, b) =>
    latestFirst(a.lastWhatsAppOrderAt ?? a.createdAt, b.lastWhatsAppOrderAt ?? b.createdAt),
  );
}

/** Buyers in the directory: customer accounts and people known only from WhatsApp orders. */
export function countCustomers(directory: readonly CustomerDirectoryEntry[]): number {
  return directory.filter((entry) => entry.role === null || entry.role === 'customer').length;
}
