import type { Brand } from '@/features/catalog/models/catalog.schema';
import type { Product } from '@/features/products/models/product.schema';
import { isProductOnSale } from '@/features/products/utils/product-pricing';
import { sortProducts } from '@/features/products/utils/product-query';
import { isWithinPeriod } from '@/shared/utils/date';

import type { Banner, Benefit, HomeSection, ProductSource } from '../models/home.schema';
import type { HomeContent } from '../repositories/home.repository';

export function selectShelfProducts(products: readonly Product[], source: ProductSource): Product[] {
  const active = products.filter((product) => product.flags.active);
  switch (source.type) {
    case 'flag':
      return sortProducts(
        active.filter((product) => product.flags[source.flag]),
        source.flag === 'newRelease' ? 'newest' : 'best_sellers',
      );
    case 'on_sale':
      return sortProducts(active.filter(isProductOnSale), 'best_sellers');
    case 'manual':
      return source.productIds.flatMap((id) => active.filter((product) => product.id === id));
  }
}

export function isBannerLive(banner: Banner, now: Date): boolean {
  return banner.active && isWithinPeriod(now, banner.startsAt, banner.endsAt);
}

interface HomeSources {
  readonly sections: readonly HomeSection[];
  readonly banners: readonly Banner[];
  readonly benefits: readonly Benefit[];
  readonly brands: readonly Brand[];
  readonly products: readonly Product[];
  readonly now: Date;
}

/** Reference implementation of GET /home shared by every data source. */
export function composeHomeContent({ sections, banners, benefits, brands, products, now }: HomeSources): HomeContent {
  const enabledSections = sections.filter((section) => section.enabled).sort((a, b) => a.position - b.position);
  const liveBanners = banners.filter((banner) => isBannerLive(banner, now)).sort((a, b) => a.position - b.position);

  const shelves: Record<string, readonly Product[]> = {};
  for (const section of enabledSections) {
    if (section.type !== 'product_shelf') continue;
    shelves[section.id] = selectShelfProducts(products, section.productSource).slice(0, section.limit);
  }

  return {
    sections: enabledSections,
    heroBanners: liveBanners.filter((banner) => banner.placement === 'hero'),
    secondaryBanners: liveBanners.filter((banner) => banner.placement === 'secondary'),
    benefits: benefits.filter((benefit) => benefit.active).sort((a, b) => a.position - b.position),
    brands: brands.filter((brand) => brand.active).sort((a, b) => a.position - b.position),
    shelves,
  };
}
