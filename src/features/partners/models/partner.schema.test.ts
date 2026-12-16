import { partnerSchema, type Partner } from './partner.schema';

const partner: Partner = {
  id: 'partner_test',
  type: 'gym',
  name: 'Academia Teste',
  contactEmail: 'contato@academia.com.br',
  city: 'São Paulo',
  state: 'SP',
  status: 'active',
  benefitModel: 'commission',
  allowedBenefitModels: ['commission', 'store_credit'],
  commissionPercentage: 5,
  referralSlug: 'academia-teste',
  createdAt: '2026-01-01T00:00:00.000Z',
};

describe('partnerSchema', () => {
  it('accepts a current model that is among the authorized ones', () => {
    expect(partnerSchema.safeParse(partner).success).toBe(true);
  });

  it('rejects a current model the administration has not authorized', () => {
    const result = partnerSchema.safeParse({ ...partner, allowedBenefitModels: ['store_credit'] });

    expect(result.success).toBe(false);
    expect(result.error?.issues[0]).toMatchObject({
      path: ['benefitModel'],
      message: 'A modalidade vigente precisa estar entre as modalidades autorizadas.',
    });
  });

  it('requires at least one authorized model', () => {
    expect(partnerSchema.safeParse({ ...partner, allowedBenefitModels: [] }).success).toBe(false);
  });
});
