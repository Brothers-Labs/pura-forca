import type { CatalogRepository } from '@/features/catalog/repositories/catalog.repository';

import type { MockDatabase } from './mock-database';
import type { MockRuntime } from './mock-runtime';

export class MockCatalogRepository implements CatalogRepository {
  constructor(
    private readonly database: MockDatabase,
    private readonly runtime: MockRuntime,
  ) {}

  async listCategories() {
    await this.runtime.delay();
    const categories = await this.database.read('categories');
    return categories.filter((category) => category.active).sort((a, b) => a.position - b.position);
  }

  async listBrands() {
    await this.runtime.delay();
    const brands = await this.database.read('brands');
    return brands.filter((brand) => brand.active).sort((a, b) => a.position - b.position);
  }

  async listManufacturers() {
    await this.runtime.delay();
    const manufacturers = await this.database.read('manufacturers');
    return manufacturers.filter((manufacturer) => manufacturer.active);
  }
}
