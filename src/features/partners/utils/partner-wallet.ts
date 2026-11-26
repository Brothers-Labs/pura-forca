import type {
  CommissionStatus,
  PartnerCommission,
  PartnerTransaction,
  PartnerWallet,
} from '../models/partner.schema';

function sumCommissions(commissions: readonly PartnerCommission[], status: CommissionStatus) {
  return commissions
    .filter((commission) => commission.status === status)
    .reduce((total, commission) => total + commission.commissionInCents, 0);
}

/**
 * Available balance is the ledger sum of non-rejected transactions, so requested
 * withdrawals immediately reserve funds and cannot be requested twice.
 */
export function calculatePartnerWallet(
  partnerId: string,
  commissions: readonly PartnerCommission[],
  transactions: readonly PartnerTransaction[],
): PartnerWallet {
  const activeTransactions = transactions.filter(
    (transaction) => transaction.status !== 'rejected',
  );
  return {
    partnerId,
    pendingInCents: sumCommissions(commissions, 'pending'),
    approvedInCents: sumCommissions(commissions, 'approved'),
    availableInCents: activeTransactions.reduce(
      (total, transaction) => total + transaction.amountInCents,
      0,
    ),
    paidInCents: sumCommissions(commissions, 'paid'),
    storeCreditInCents: activeTransactions
      .filter((transaction) => transaction.type === 'store_credit_conversion')
      .reduce((total, transaction) => total - transaction.amountInCents, 0),
  };
}

export function calculateAttributedSales(commissions: readonly PartnerCommission[]) {
  const valid = commissions.filter((commission) => commission.status !== 'reversed');
  const totalInCents = valid.reduce((total, commission) => total + commission.orderTotalInCents, 0);
  return {
    ordersCount: valid.length,
    totalInCents,
    averageTicketInCents: valid.length > 0 ? Math.round(totalInCents / valid.length) : 0,
  };
}
