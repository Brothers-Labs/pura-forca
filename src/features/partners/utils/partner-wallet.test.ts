import type { PartnerCommission, PartnerTransaction } from '../models/partner.schema';

import { calculateAttributedSales, calculatePartnerWallet } from './partner-wallet';

const commission = (overrides: Partial<PartnerCommission>): PartnerCommission => ({
  id: 'c',
  partnerId: 'partner_1',
  orderNumber: 'PF-1',
  orderTotalInCents: 10000,
  commissionInCents: 800,
  status: 'pending',
  createdAt: '2026-11-01T00:00:00Z',
  updatedAt: '2026-11-01T00:00:00Z',
  ...overrides,
});

const transaction = (overrides: Partial<PartnerTransaction>): PartnerTransaction => ({
  id: 't',
  partnerId: 'partner_1',
  type: 'commission_release',
  amountInCents: 800,
  description: 'Liberação',
  status: 'completed',
  createdAt: '2026-11-01T00:00:00Z',
  ...overrides,
});

describe('calculatePartnerWallet', () => {
  it('derives balances from commissions and the transaction ledger', () => {
    const wallet = calculatePartnerWallet(
      'partner_1',
      [
        commission({ status: 'pending', commissionInCents: 100 }),
        commission({ status: 'approved', commissionInCents: 200 }),
        commission({ status: 'paid', commissionInCents: 300 }),
      ],
      [
        transaction({ amountInCents: 1000 }),
        transaction({ type: 'withdrawal', amountInCents: -400, status: 'requested' }),
        transaction({ type: 'store_credit_conversion', amountInCents: -100 }),
        transaction({ type: 'withdrawal', amountInCents: -9999, status: 'rejected' }),
      ],
    );
    expect(wallet).toEqual({
      partnerId: 'partner_1',
      pendingInCents: 100,
      approvedInCents: 200,
      availableInCents: 500,
      paidInCents: 300,
      storeCreditInCents: 100,
    });
  });
});

describe('calculateAttributedSales', () => {
  it('ignores reversed commissions', () => {
    expect(
      calculateAttributedSales([
        commission({ orderTotalInCents: 10000 }),
        commission({ orderTotalInCents: 20000 }),
        commission({ orderTotalInCents: 50000, status: 'reversed' }),
      ]),
    ).toEqual({ ordersCount: 2, totalInCents: 30000, averageTicketInCents: 15000 });
  });
});
