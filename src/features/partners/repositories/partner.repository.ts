import type {
  BenefitChangeRequest,
  Partner,
  PartnerApplication,
  PartnerBenefitRequest,
  PartnerCommission,
  PartnerCouponPerformance,
  PartnerDashboard,
  PartnerTransaction,
  PartnerWallet,
  WithdrawalRequest,
} from '../models/partner.schema';

/** Operations scoped to the authenticated partner ("/partners/me"). */
export interface PartnerRepository {
  getMe(): Promise<Partner>;
  getDashboard(): Promise<PartnerDashboard>;
  listCoupons(): Promise<readonly PartnerCouponPerformance[]>;
  listCommissions(): Promise<readonly PartnerCommission[]>;
  getWallet(): Promise<PartnerWallet>;
  listTransactions(): Promise<readonly PartnerTransaction[]>;
  listBenefitRequests(): Promise<readonly PartnerBenefitRequest[]>;
  requestWithdrawal(request: WithdrawalRequest): Promise<PartnerTransaction>;
  requestStoreCreditConversion(request: WithdrawalRequest): Promise<PartnerTransaction>;
  requestBenefitChange(request: BenefitChangeRequest): Promise<PartnerBenefitRequest>;
  submitApplication(application: PartnerApplication): Promise<void>;
}
