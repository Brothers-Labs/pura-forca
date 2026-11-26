import { paginate } from '@/core/api/api-contracts';
import { AppError } from '@/core/errors/app-error';
import type { ProductQuery } from '@/features/products/models/product.schema';
import type {
  ProductListResult,
  ProductRepository,
} from '@/features/products/repositories/product.repository';
import { DEFAULT_PAGE_SIZE, queryProducts } from '@/features/products/utils/product-query';
import { selectRelatedProducts } from '@/features/products/utils/related-products';

import type { MockDatabase } from './mock-database';
import { loadCatalogProducts } from './mock-product-mapper';
import { mockScenarios, throwSimulatedNetworkFailure, type MockRuntime } from './mock-runtime';

export class MockProductRepository implements ProductRepository {
  constructor(
    private readonly database: MockDatabase,
    private readonly runtime: MockRuntime,
  ) {}

  async list(query: ProductQuery): Promise<ProductListResult> {
    await this.runtime.delay();
    if (query.search?.trim() === mockScenarios.networkFailureSearchTerm) {
      throwSimulatedNetworkFailure();
    }
    const [products, categories] = await Promise.all([
      loadCatalogProducts(this.database),
      this.database.read('categories'),
    ]);
    const { items, facets } = queryProducts(products, query, categories);
    const page = paginate(items, {
      page: query.page ?? 1,
      pageSize: query.pageSize ?? DEFAULT_PAGE_SIZE,
    });
    return { ...page, facets };
  }

  async getBySlug(slug: string) {
    await this.runtime.delay();
    const products = await loadCatalogProducts(this.database);
    const product = products.find((item) => item.slug === slug && item.flags.active);
    if (!product) throw new AppError('PRODUCT_NOT_FOUND');
    return product;
  }

  async listRelated(productId: string, limit: number) {
    await this.runtime.delay();
    return selectRelatedProducts(await loadCatalogProducts(this.database), productId, limit);
  }

  async listReviews(productId: string) {
    await this.runtime.delay();
    const reviews = await this.database.read('reviews');
    return reviews
      .filter((review) => review.productId === productId && review.status === 'approved')
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
}
