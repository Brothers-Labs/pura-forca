import type { HomeContent, HomeRepository } from '@/features/home/repositories/home.repository';
import { composeHomeContent } from '@/features/home/utils/home-content';

import type { MockDatabase } from './mock-database';
import { loadCatalogProducts } from './mock-product-mapper';
import type { MockRuntime } from './mock-runtime';

export class MockHomeRepository implements HomeRepository {
  constructor(
    private readonly database: MockDatabase,
    private readonly runtime: MockRuntime,
  ) {}

  async getHomeContent(): Promise<HomeContent> {
    await this.runtime.delay();
    const [sections, banners, benefits, brands, products] = await Promise.all([
      this.database.read('homeSections'),
      this.database.read('banners'),
      this.database.read('benefits'),
      this.database.read('brands'),
      loadCatalogProducts(this.database),
    ]);
    return composeHomeContent({ sections, banners, benefits, brands, products, now: new Date() });
  }
}
