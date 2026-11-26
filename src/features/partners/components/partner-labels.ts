import type {
  BenefitModel,
  CommissionStatus,
  PartnerTransactionType,
  PartnerType,
} from '../models/partner.schema';

export const partnerTypeLabels: Readonly<Record<PartnerType, string>> = {
  gym: 'Academia',
  personal_trainer: 'Personal trainer',
  influencer: 'Influenciador',
  reseller: 'Revendedor',
  commercial: 'Parceiro comercial',
};

export const benefitModelLabels: Readonly<Record<BenefitModel, string>> = {
  commission: 'Comissão financeira',
  store_credit: 'Crédito para compras',
  student_discount: 'Desconto exclusivo para alunos',
  hybrid: 'Modelo híbrido',
};

export const commissionStatusLabels: Readonly<Record<CommissionStatus, string>> = {
  pending: 'Pendente',
  approved: 'Aprovada',
  available: 'Disponível',
  paid: 'Paga',
  reversed: 'Estornada',
};

export const commissionStatusTones = {
  pending: 'warning',
  approved: 'info',
  available: 'success',
  paid: 'neutral',
  reversed: 'danger',
} as const satisfies Record<CommissionStatus, string>;

export const transactionTypeLabels: Readonly<Record<PartnerTransactionType, string>> = {
  commission_release: 'Comissão liberada',
  withdrawal: 'Resgate',
  store_credit_conversion: 'Conversão em crédito',
  reversal: 'Estorno',
};
