import type { BackendCapabilities } from '@/core/config/backend-capabilities';

import type { HomeContent, HomeRepository } from '../repositories/home.repository';

export interface HomeService {
  getHomeContent(): Promise<HomeContent>;
}

/** Drops sections that would render empty, so a misconfigured shelf never shows a blank block. */
export function removeEmptySections(content: HomeContent): HomeContent {
  return {
    ...content,
    sections: content.sections.filter((section) => {
      switch (section.type) {
        case 'hero':
          return content.heroBanners.length > 0;
        case 'secondary_banners':
          return content.secondaryBanners.length > 0;
        case 'benefits':
          return content.benefits.length > 0;
        case 'brands':
          return content.brands.length > 0;
        case 'product_shelf':
          return (content.shelves[section.id]?.length ?? 0) > 0;
        case 'partners_cta':
          return true;
      }
    }),
  };
}

/** Card installments need the online checkout; the benefit stays stored until it returns. */
export function hideUnavailableBenefits(
  content: HomeContent,
  capabilities: Pick<BackendCapabilities, 'onlineCheckout'>,
): HomeContent {
  if (capabilities.onlineCheckout) return content;
  return {
    ...content,
    benefits: content.benefits.filter((benefit) => benefit.icon !== 'installments'),
  };
}

export function createHomeService(
  repository: HomeRepository,
  capabilities: Pick<BackendCapabilities, 'onlineCheckout'>,
): HomeService {
  return {
    getHomeContent: async () =>
      removeEmptySections(hideUnavailableBenefits(await repository.getHomeContent(), capabilities)),
  };
}
