import { z } from 'zod';

import { dataResponseSchema } from '@/core/api/api-contracts';
import type { HttpClient } from '@/core/api/http-client';
import {
  authSessionSchema,
  type ChangePasswordInput,
  type ForgotPasswordInput,
  type LoginInput,
  type RegisterInput,
  type ResetPasswordInput,
} from '@/features/auth/models/auth.schema';
import type { AuthRepository } from '@/features/auth/repositories/auth.repository';
import {
  addressSchema,
  customerSchema,
  type AddressInput,
  type CustomerProfileUpdate,
} from '@/features/customers/models/customer.schema';
import type { CustomerRepository } from '@/features/customers/repositories/customer.repository';
import {
  partnerBenefitRequestSchema,
  partnerCommissionSchema,
  partnerSchema,
  partnerTransactionSchema,
  partnerWalletSchema,
  type BenefitChangeRequest,
  type PartnerApplication,
  type WithdrawalRequest,
} from '@/features/partners/models/partner.schema';
import type { PartnerRepository } from '@/features/partners/repositories/partner.repository';

const emptyResponseSchema = z.unknown();

export class HttpAuthRepository implements AuthRepository {
  constructor(private readonly http: HttpClient) {}

  async login(input: LoginInput) {
    const response = await this.http.request('/auth/login', {
      method: 'POST',
      body: input,
      schema: dataResponseSchema(authSessionSchema),
    });
    return response.data;
  }

  async register({ passwordConfirmation: _confirmation, ...input }: RegisterInput) {
    const response = await this.http.request('/auth/register', {
      method: 'POST',
      body: input,
      schema: dataResponseSchema(authSessionSchema),
    });
    return response.data;
  }

  async logout() {
    await this.http.request('/auth/logout', { method: 'POST', schema: emptyResponseSchema });
  }

  async requestPasswordReset(input: ForgotPasswordInput) {
    await this.http.request('/auth/forgot-password', {
      method: 'POST',
      body: input,
      schema: emptyResponseSchema,
    });
    return { demoToken: null };
  }

  async resetPassword({ passwordConfirmation: _confirmation, ...input }: ResetPasswordInput) {
    await this.http.request('/auth/reset-password', {
      method: 'POST',
      body: input,
      schema: emptyResponseSchema,
    });
  }

  async changePassword({ passwordConfirmation: _confirmation, ...input }: ChangePasswordInput) {
    await this.http.request('/customers/me/password', {
      method: 'POST',
      body: input,
      schema: emptyResponseSchema,
    });
  }
}

export class HttpCustomerRepository implements CustomerRepository {
  constructor(private readonly http: HttpClient) {}

  async getMe() {
    const response = await this.http.request('/customers/me', {
      schema: dataResponseSchema(customerSchema),
    });
    return response.data;
  }

  async updateMe(update: CustomerProfileUpdate) {
    const response = await this.http.request('/customers/me', {
      method: 'PATCH',
      body: update,
      schema: dataResponseSchema(customerSchema),
    });
    return response.data;
  }

  async listAddresses() {
    const response = await this.http.request('/customers/me/addresses', {
      schema: dataResponseSchema(z.array(addressSchema)),
    });
    return response.data;
  }

  async createAddress(input: AddressInput) {
    const response = await this.http.request('/customers/me/addresses', {
      method: 'POST',
      body: input,
      schema: dataResponseSchema(addressSchema),
    });
    return response.data;
  }

  async updateAddress(addressId: string, input: AddressInput) {
    const response = await this.http.request(
      `/customers/me/addresses/${encodeURIComponent(addressId)}`,
      { method: 'PATCH', body: input, schema: dataResponseSchema(addressSchema) },
    );
    return response.data;
  }

  async deleteAddress(addressId: string) {
    await this.http.request(`/customers/me/addresses/${encodeURIComponent(addressId)}`, {
      method: 'DELETE',
      schema: emptyResponseSchema,
    });
  }
}

export class HttpPartnerRepository implements PartnerRepository {
  constructor(private readonly http: HttpClient) {}

  async getMe() {
    const response = await this.http.request('/partners/me', {
      schema: dataResponseSchema(partnerSchema),
    });
    return response.data;
  }

  async getDashboard() {
    const response = await this.http.request('/partners/me/dashboard', {
      schema: dataResponseSchema(
        z.object({
          attributedSalesInCents: z.number().int(),
          ordersCount: z.number().int(),
          conversionRatePercentage: z.number().nullable(),
          averageTicketInCents: z.number().int(),
          wallet: partnerWalletSchema,
          recentTransactions: z.array(partnerTransactionSchema),
        }),
      ),
    });
    return response.data;
  }

  async listCoupons() {
    const response = await this.http.request('/partners/me/coupons', {
      schema: dataResponseSchema(
        z.array(
          z.object({
            couponId: z.string(),
            code: z.string(),
            description: z.string(),
            referralUrl: z.string(),
            usageCount: z.number().int(),
            usageLimit: z.number().int().nullable(),
            expiresAt: z.string().nullable(),
            active: z.boolean(),
          }),
        ),
      ),
    });
    return response.data;
  }

  async listCommissions() {
    const response = await this.http.request('/partners/me/commissions', {
      schema: dataResponseSchema(z.array(partnerCommissionSchema)),
    });
    return response.data;
  }

  async getWallet() {
    const response = await this.http.request('/partners/me/wallet', {
      schema: dataResponseSchema(partnerWalletSchema),
    });
    return response.data;
  }

  async listTransactions() {
    const response = await this.http.request('/partners/me/transactions', {
      schema: dataResponseSchema(z.array(partnerTransactionSchema)),
    });
    return response.data;
  }

  async listBenefitRequests() {
    const response = await this.http.request('/partners/me/benefit-requests', {
      schema: dataResponseSchema(z.array(partnerBenefitRequestSchema)),
    });
    return response.data;
  }

  async requestWithdrawal(request: WithdrawalRequest) {
    const response = await this.http.request('/partners/me/withdrawals', {
      method: 'POST',
      body: request,
      schema: dataResponseSchema(partnerTransactionSchema),
    });
    return response.data;
  }

  async requestStoreCreditConversion(request: WithdrawalRequest) {
    const response = await this.http.request('/partners/me/credit-conversions', {
      method: 'POST',
      body: request,
      schema: dataResponseSchema(partnerTransactionSchema),
    });
    return response.data;
  }

  async requestBenefitChange(request: BenefitChangeRequest) {
    const response = await this.http.request('/partners/me/benefit-requests', {
      method: 'POST',
      body: request,
      schema: dataResponseSchema(partnerBenefitRequestSchema),
    });
    return response.data;
  }

  async submitApplication(application: PartnerApplication) {
    await this.http.request('/partners/applications', {
      method: 'POST',
      body: application,
      schema: emptyResponseSchema,
    });
  }
}
