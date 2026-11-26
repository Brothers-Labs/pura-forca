import { parseOrThrow } from '@/shared/utils/validation';

import {
  benefitChangeRequestSchema,
  partnerApplicationSchema,
  withdrawalRequestSchema,
} from '../models/partner.schema';
import type { PartnerRepository } from '../repositories/partner.repository';

export interface PartnerService extends Omit<
  PartnerRepository,
  | 'requestWithdrawal'
  | 'requestStoreCreditConversion'
  | 'requestBenefitChange'
  | 'submitApplication'
> {
  requestWithdrawal(input: unknown): ReturnType<PartnerRepository['requestWithdrawal']>;
  requestStoreCreditConversion(
    input: unknown,
  ): ReturnType<PartnerRepository['requestStoreCreditConversion']>;
  requestBenefitChange(input: unknown): ReturnType<PartnerRepository['requestBenefitChange']>;
  submitApplication(input: unknown): Promise<void>;
}

export function createPartnerService(repository: PartnerRepository): PartnerService {
  return {
    getMe: () => repository.getMe(),
    getDashboard: () => repository.getDashboard(),
    listCoupons: () => repository.listCoupons(),
    listCommissions: () => repository.listCommissions(),
    getWallet: () => repository.getWallet(),
    listTransactions: () => repository.listTransactions(),
    listBenefitRequests: () => repository.listBenefitRequests(),
    requestWithdrawal: async (input) =>
      repository.requestWithdrawal(parseOrThrow(withdrawalRequestSchema, input)),
    requestStoreCreditConversion: async (input) =>
      repository.requestStoreCreditConversion(parseOrThrow(withdrawalRequestSchema, input)),
    requestBenefitChange: async (input) =>
      repository.requestBenefitChange(parseOrThrow(benefitChangeRequestSchema, input)),
    submitApplication: async (input) =>
      repository.submitApplication(parseOrThrow(partnerApplicationSchema, input)),
  };
}
