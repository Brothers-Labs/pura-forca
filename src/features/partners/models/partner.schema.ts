import { z } from 'zod';

import { isoDateTimeSchema, moneyInCentsSchema } from '@/shared/models/common.schema';

export const partnerTypeSchema = z.enum([
  'gym',
  'personal_trainer',
  'influencer',
  'reseller',
  'commercial',
]);
export type PartnerType = z.infer<typeof partnerTypeSchema>;

export const benefitModelSchema = z.enum([
  'commission',
  'store_credit',
  'student_discount',
  'hybrid',
]);
export type BenefitModel = z.infer<typeof benefitModelSchema>;

export const partnerSchema = z
  .object({
    id: z.string().min(1),
    type: partnerTypeSchema,
    name: z.string().min(2),
    contactEmail: z.email(),
    city: z.string().min(2),
    state: z.string().length(2),
    status: z.enum(['active', 'pending', 'suspended']),
    benefitModel: benefitModelSchema,
    /** Models the administration has authorized for this partner. */
    allowedBenefitModels: z.array(benefitModelSchema).min(1),
    commissionPercentage: z.number().min(0).max(100),
    referralSlug: z.string().min(1),
    createdAt: isoDateTimeSchema,
  })
  .refine((partner) => partner.allowedBenefitModels.includes(partner.benefitModel), {
    path: ['benefitModel'],
    message: 'A modalidade vigente precisa estar entre as modalidades autorizadas.',
  });
export type Partner = z.infer<typeof partnerSchema>;

export const commissionStatusSchema = z.enum([
  'pending',
  'approved',
  'available',
  'paid',
  'reversed',
]);
export type CommissionStatus = z.infer<typeof commissionStatusSchema>;

export const partnerCommissionSchema = z.object({
  id: z.string().min(1),
  partnerId: z.string().min(1),
  orderNumber: z.string().min(1),
  orderTotalInCents: moneyInCentsSchema,
  commissionInCents: moneyInCentsSchema,
  status: commissionStatusSchema,
  createdAt: isoDateTimeSchema,
  updatedAt: isoDateTimeSchema,
});
export type PartnerCommission = z.infer<typeof partnerCommissionSchema>;

export const partnerTransactionTypeSchema = z.enum([
  'commission_release',
  'withdrawal',
  'store_credit_conversion',
  'reversal',
]);
export type PartnerTransactionType = z.infer<typeof partnerTransactionTypeSchema>;

export const partnerTransactionSchema = z.object({
  id: z.string().min(1),
  partnerId: z.string().min(1),
  type: partnerTransactionTypeSchema,
  /** Positive values credit the wallet; negative values debit it. */
  amountInCents: z.number().int(),
  description: z.string().min(1),
  status: z.enum(['requested', 'completed', 'rejected']),
  createdAt: isoDateTimeSchema,
});
export type PartnerTransaction = z.infer<typeof partnerTransactionSchema>;

export const partnerWalletSchema = z.object({
  partnerId: z.string().min(1),
  pendingInCents: z.number().int(),
  approvedInCents: z.number().int(),
  availableInCents: z.number().int(),
  paidInCents: z.number().int(),
  storeCreditInCents: z.number().int(),
});
export type PartnerWallet = z.infer<typeof partnerWalletSchema>;

export interface PartnerDashboard {
  readonly attributedSalesInCents: number;
  readonly ordersCount: number;
  readonly conversionRatePercentage: number | null;
  readonly averageTicketInCents: number;
  readonly wallet: PartnerWallet;
  readonly recentTransactions: readonly PartnerTransaction[];
}

export interface PartnerCouponPerformance {
  readonly couponId: string;
  readonly code: string;
  readonly description: string;
  readonly referralUrl: string;
  readonly usageCount: number;
  readonly usageLimit: number | null;
  readonly expiresAt: string | null;
  readonly active: boolean;
}

export const withdrawalRequestSchema = z.object({
  amountInCents: z.number().int().positive('Informe um valor maior que zero.'),
});
export type WithdrawalRequest = z.infer<typeof withdrawalRequestSchema>;

export const benefitChangeRequestSchema = z.object({
  requestedModel: benefitModelSchema,
  justification: z.string().trim().max(500).nullable(),
});
export type BenefitChangeRequest = z.infer<typeof benefitChangeRequestSchema>;

export const partnerBenefitRequestSchema = benefitChangeRequestSchema.extend({
  id: z.string().min(1),
  partnerId: z.string().min(1),
  status: z.enum(['pending', 'approved', 'rejected']),
  createdAt: isoDateTimeSchema,
});
export type PartnerBenefitRequest = z.infer<typeof partnerBenefitRequestSchema>;

export const partnerApplicationSchema = z.object({
  type: partnerTypeSchema,
  name: z.string().trim().min(2, 'Informe o nome.'),
  contactName: z.string().trim().min(3, 'Informe o responsável.'),
  email: z.email('Informe um e-mail válido.'),
  phone: z
    .string()
    .trim()
    .transform((value) => value.replace(/\D/g, ''))
    .pipe(z.string().regex(/^\d{10,11}$/, 'Informe um telefone com DDD.')),
  city: z.string().trim().min(2, 'Informe a cidade.'),
  state: z.string().trim().length(2, 'Use a sigla do estado.'),
  message: z.string().trim().max(800).nullable(),
});
export type PartnerApplication = z.infer<typeof partnerApplicationSchema>;
