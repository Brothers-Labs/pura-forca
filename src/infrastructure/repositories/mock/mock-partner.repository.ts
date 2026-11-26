import { AppError } from '@/core/errors/app-error';
import type {
  BenefitChangeRequest,
  Partner,
  PartnerApplication,
  PartnerBenefitRequest,
  PartnerTransaction,
  PartnerTransactionType,
  WithdrawalRequest,
} from '@/features/partners/models/partner.schema';
import type { PartnerRepository } from '@/features/partners/repositories/partner.repository';
import {
  calculateAttributedSales,
  calculatePartnerWallet,
} from '@/features/partners/utils/partner-wallet';
import { nowIso } from '@/shared/utils/date';
import { generateId } from '@/shared/utils/id';

import type { MockDatabase } from './mock-database';
import type { MockRuntime } from './mock-runtime';
import { requireCurrentUser, type CurrentUserReader } from './mock-session';

const RECENT_TRANSACTIONS_LIMIT = 5;

function ownedBy<TItem extends { readonly partnerId: string }>(
  items: readonly TItem[],
  partnerId: string,
): TItem[] {
  return items.filter((item) => item.partnerId === partnerId);
}

export class MockPartnerRepository implements PartnerRepository {
  constructor(
    private readonly database: MockDatabase,
    private readonly runtime: MockRuntime,
    private readonly readCurrentUser: CurrentUserReader,
    private readonly siteUrl: string,
  ) {}

  async getMe() {
    await this.runtime.delay();
    return this.resolvePartner();
  }

  async getDashboard() {
    await this.runtime.delay();
    const partner = await this.resolvePartner();
    const [commissions, transactions] = await Promise.all([
      this.database.read('partnerCommissions').then((items) => ownedBy(items, partner.id)),
      this.database.read('partnerTransactions').then((items) => ownedBy(items, partner.id)),
    ]);
    const sales = calculateAttributedSales(commissions);
    return {
      attributedSalesInCents: sales.totalInCents,
      ordersCount: sales.ordersCount,
      // Conversion requires visit tracking, which only the backend can provide.
      conversionRatePercentage: null,
      averageTicketInCents: sales.averageTicketInCents,
      wallet: calculatePartnerWallet(partner.id, commissions, transactions),
      recentTransactions: [...transactions]
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .slice(0, RECENT_TRANSACTIONS_LIMIT),
    };
  }

  async listCoupons() {
    await this.runtime.delay();
    const partner = await this.resolvePartner();
    const coupons = await this.database.read('coupons');
    return coupons
      .filter((coupon) => coupon.partnerId === partner.id)
      .map((coupon) => ({
        couponId: coupon.id,
        code: coupon.code,
        description: coupon.description,
        referralUrl: `${this.siteUrl}/?cupom=${coupon.code}&parceiro=${partner.referralSlug}`,
        usageCount: coupon.usageCount,
        usageLimit: coupon.usageLimit,
        expiresAt: coupon.expiresAt,
        active: coupon.active,
      }));
  }

  async listCommissions() {
    await this.runtime.delay();
    const partner = await this.resolvePartner();
    const commissions = await this.database
      .read('partnerCommissions')
      .then((items) => ownedBy(items, partner.id));
    return [...commissions].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async getWallet() {
    await this.runtime.delay();
    const partner = await this.resolvePartner();
    const [commissions, transactions] = await Promise.all([
      this.database.read('partnerCommissions').then((items) => ownedBy(items, partner.id)),
      this.database.read('partnerTransactions').then((items) => ownedBy(items, partner.id)),
    ]);
    return calculatePartnerWallet(partner.id, commissions, transactions);
  }

  async listTransactions() {
    await this.runtime.delay();
    const partner = await this.resolvePartner();
    const transactions = await this.database
      .read('partnerTransactions')
      .then((items) => ownedBy(items, partner.id));
    return [...transactions].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async listBenefitRequests() {
    await this.runtime.delay();
    const partner = await this.resolvePartner();
    const requests = await this.database
      .read('partnerBenefitRequests')
      .then((items) => ownedBy(items, partner.id));
    return [...requests].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  requestWithdrawal(request: WithdrawalRequest) {
    return this.debitWallet('withdrawal', request, 'Solicitação de resgate');
  }

  requestStoreCreditConversion(request: WithdrawalRequest) {
    return this.debitWallet(
      'store_credit_conversion',
      request,
      'Conversão em crédito para compras',
    );
  }

  async requestBenefitChange(request: BenefitChangeRequest) {
    await this.runtime.delay();
    const partner = await this.resolvePartner();
    if (!partner.allowedBenefitModels.includes(request.requestedModel)) {
      throw new AppError('FORBIDDEN', 'Modalidade não autorizada para este parceiro.');
    }
    if (partner.benefitModel === request.requestedModel) {
      throw new AppError('VALIDATION_FAILED', 'Esta já é a sua modalidade atual.');
    }
    const existing = await this.database
      .read('partnerBenefitRequests')
      .then((items) => ownedBy(items, partner.id));
    if (existing.some((item) => item.status === 'pending')) {
      throw new AppError('CONFLICT', 'Já existe uma solicitação de alteração em análise.');
    }
    const benefitRequest: PartnerBenefitRequest = {
      ...request,
      id: generateId('benefit_request'),
      partnerId: partner.id,
      status: 'pending',
      createdAt: nowIso(),
    };
    await this.database.update('partnerBenefitRequests', (requests) => [
      ...requests,
      benefitRequest,
    ]);
    return benefitRequest;
  }

  async submitApplication(application: PartnerApplication) {
    await this.runtime.delay();
    const partners = await this.database.read('partners');
    if (partners.some((partner) => partner.contactEmail === application.email.toLowerCase())) {
      throw new AppError('CONFLICT', 'Já existe uma solicitação de parceria para este e-mail.');
    }
    const partner: Partner = {
      id: generateId('partner'),
      type: application.type,
      name: application.name,
      contactEmail: application.email.toLowerCase(),
      city: application.city,
      state: application.state.toUpperCase(),
      status: 'pending',
      benefitModel: 'commission',
      allowedBenefitModels: ['commission'],
      commissionPercentage: 0,
      referralSlug: generateId('ref'),
      createdAt: nowIso(),
    };
    await this.database.write('partners', [...partners, partner]);
  }

  private async debitWallet(
    type: Extract<PartnerTransactionType, 'withdrawal' | 'store_credit_conversion'>,
    request: WithdrawalRequest,
    description: string,
  ): Promise<PartnerTransaction> {
    await this.runtime.delay();
    const partner = await this.resolvePartner();
    const wallet = await this.getWallet();
    if (request.amountInCents > wallet.availableInCents) {
      throw new AppError('VALIDATION_FAILED', 'Valor maior que o saldo disponível.');
    }
    const transaction: PartnerTransaction = {
      id: generateId('transaction'),
      partnerId: partner.id,
      type,
      amountInCents: -request.amountInCents,
      description,
      status: type === 'withdrawal' ? 'requested' : 'completed',
      createdAt: nowIso(),
    };
    await this.database.update('partnerTransactions', (transactions) => [
      ...transactions,
      transaction,
    ]);
    return transaction;
  }

  private async resolvePartner(): Promise<Partner> {
    const user = requireCurrentUser(this.readCurrentUser, ['partner']);
    const partners = await this.database.read('partners');
    const partner = partners.find((candidate) => candidate.id === user.partnerId);
    if (!partner) throw new AppError('FORBIDDEN', 'Conta sem parceria vinculada.');
    return partner;
  }
}
