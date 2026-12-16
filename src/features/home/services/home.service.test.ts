import benefitsSeed from '@/mocks/data/benefits.json';

import { benefitSchema } from '../models/home.schema';
import type { HomeContent, HomeRepository } from '../repositories/home.repository';
import { createHomeService, hideUnavailableBenefits } from './home.service';

function buildContent(benefits: HomeContent['benefits']): HomeContent {
  return {
    sections: [{ id: 'benefits', type: 'benefits', position: 1, enabled: true }],
    heroBanners: [],
    secondaryBanners: [],
    benefits,
    brands: [],
    shelves: {},
  };
}

const content = buildContent(benefitSchema.array().parse(benefitsSeed));

describe('hideUnavailableBenefits', () => {
  it('keeps every benefit while the store sells online', () => {
    expect(hideUnavailableBenefits(content, { onlineCheckout: true })).toBe(content);
  });

  it('hides the card installments benefit without online checkout', () => {
    const visible = hideUnavailableBenefits(content, { onlineCheckout: false });

    expect(visible.benefits.map((benefit) => benefit.icon)).toEqual([
      'original',
      'delivery',
      'secure',
      'support',
    ]);
  });
});

describe('getHomeContent', () => {
  it('drops the benefits section when installments were its only benefit', async () => {
    const installments = content.benefits.filter((benefit) => benefit.icon === 'installments');
    const repository: HomeRepository = { getHomeContent: async () => buildContent(installments) };

    const visible = await createHomeService(repository, { onlineCheckout: false }).getHomeContent();

    expect(visible.benefits).toEqual([]);
    expect(visible.sections).toEqual([]);
  });
});
