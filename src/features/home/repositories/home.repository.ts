import type { Brand } from '@/features/catalog/models/catalog.schema';
import type { Product } from '@/features/products/models/product.schema';

import type { Banner, Benefit, HomeSection } from '../models/home.schema';

/**
 * Everything the Home needs in a single round-trip (GET /home), avoiding a request
 * waterfall per shelf.
 */
export interface HomeContent {
  readonly sections: readonly HomeSection[];
  readonly heroBanners: readonly Banner[];
  readonly secondaryBanners: readonly Banner[];
  readonly benefits: readonly Benefit[];
  readonly brands: readonly Brand[];
  readonly shelves: Readonly<Record<string, readonly Product[]>>;
}

export interface HomeRepository {
  getHomeContent(): Promise<HomeContent>;
}
