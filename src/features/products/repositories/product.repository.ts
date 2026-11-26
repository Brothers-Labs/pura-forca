import type { PaginatedResult } from '@/core/api/api-contracts';

import type { Product, ProductFacets, ProductQuery } from '../models/product.schema';
import type { Review } from '../models/review.schema';

export interface ProductListResult extends PaginatedResult<Product> {
  readonly facets: ProductFacets;
}

export interface ProductRepository {
  list(query: ProductQuery, signal?: AbortSignal): Promise<ProductListResult>;
  getBySlug(slug: string): Promise<Product>;
  listRelated(productId: string, limit: number): Promise<readonly Product[]>;
  listReviews(productId: string): Promise<readonly Review[]>;
}
