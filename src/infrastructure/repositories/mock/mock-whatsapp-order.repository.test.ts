import type { WhatsAppOrder } from '@/features/checkout/models/whatsapp-order.schema';
import type { CustomerContact } from '@/features/customers/models/customer.schema';

import { registerWhatsAppOrderContact } from './mock-whatsapp-order.repository';

function order(overrides: Partial<WhatsAppOrder> = {}): WhatsAppOrder {
  return {
    id: 'whatsapp_order_1',
    number: 'WA-1001',
    channelId: 'channel-1',
    customerId: null,
    customer: {
      name: 'Maria Silva',
      email: 'maria@email.com',
      phone: '47999991234',
      cpf: '52998224725',
    },
    items: [
      {
        productId: 'product-1',
        variantId: null,
        sku: 'SKU-1',
        name: 'Whey',
        variantName: null,
        unitPriceInCents: 15000,
        quantity: 1,
        totalInCents: 15000,
      },
    ],
    coupon: null,
    totals: { subtotalInCents: 15000, discountInCents: 0, estimatedTotalInCents: 15000 },
    status: 'awaiting_contact',
    createdAt: '2026-12-10T10:00:00Z',
    updatedAt: '2026-12-10T10:00:00Z',
    ...overrides,
  };
}

describe('registerWhatsAppOrderContact', () => {
  it('registers a new contact from the order', () => {
    const [contact] = registerWhatsAppOrderContact([], order());
    expect(contact).toEqual({
      id: expect.any(String),
      name: 'Maria Silva',
      email: 'maria@email.com',
      phone: '47999991234',
      cpf: '52998224725',
      customerId: null,
      whatsAppOrdersCount: 1,
      lastWhatsAppOrderAt: '2026-12-10T10:00:00Z',
      createdAt: '2026-12-10T10:00:00Z',
    });
  });

  it('refreshes the contact with the same CPF and keeps the linked account', () => {
    const existing: CustomerContact = {
      id: 'contact-1',
      name: 'Maria',
      email: 'antigo@email.com',
      phone: '4733334444',
      cpf: '52998224725',
      customerId: 'account-1',
      whatsAppOrdersCount: 2,
      lastWhatsAppOrderAt: '2026-12-01T10:00:00Z',
      createdAt: '2026-11-01T10:00:00Z',
    };
    const other: CustomerContact = { ...existing, id: 'contact-2', cpf: '11144477735' };

    const contacts = registerWhatsAppOrderContact([existing, other], order());

    expect(contacts).toHaveLength(2);
    expect(contacts[0]).toEqual({
      ...existing,
      name: 'Maria Silva',
      email: 'maria@email.com',
      phone: '47999991234',
      whatsAppOrdersCount: 3,
      lastWhatsAppOrderAt: '2026-12-10T10:00:00Z',
    });
    expect(contacts[1]).toBe(other);
  });

  it('links the account of a signed-in order', () => {
    const visitorContacts = registerWhatsAppOrderContact([], order());
    const [linked] = registerWhatsAppOrderContact(
      visitorContacts,
      order({ customerId: 'account-1' }),
    );
    expect(linked?.customerId).toBe('account-1');
  });

  describe('without CPF', () => {
    const withoutCpf = (overrides: Partial<WhatsAppOrder['customer']> = {}) =>
      order({ customer: { ...order().customer, cpf: null, ...overrides } });

    it('registers a contact keyed by e-mail', () => {
      const [contact] = registerWhatsAppOrderContact([], withoutCpf());
      expect(contact?.cpf).toBeNull();
      expect(contact?.email).toBe('maria@email.com');
    });

    it('joins the contact with the same e-mail, whatever its CPF', () => {
      const [withCpf] = registerWhatsAppOrderContact([], order());
      const contacts = registerWhatsAppOrderContact(
        withCpf ? [withCpf] : [],
        withoutCpf({ email: 'MARIA@email.com' }),
      );
      expect(contacts).toHaveLength(1);
      expect(contacts[0]?.whatsAppOrdersCount).toBe(2);
      expect(contacts[0]?.cpf).toBe('52998224725');
    });

    it('completes the contact when a later order brings the CPF', () => {
      const first = registerWhatsAppOrderContact([], withoutCpf());
      const contacts = registerWhatsAppOrderContact(first, order());
      expect(contacts).toHaveLength(1);
      expect(contacts[0]?.cpf).toBe('52998224725');
      expect(contacts[0]?.whatsAppOrdersCount).toBe(2);
    });

    it('keeps another CPF under the same e-mail as another contact', () => {
      const first = registerWhatsAppOrderContact([], order());
      const contacts = registerWhatsAppOrderContact(
        first,
        order({ customer: { ...order().customer, cpf: '11144477735' } }),
      );
      expect(contacts.map((contact) => contact.cpf)).toEqual(['52998224725', '11144477735']);
    });
  });
});
