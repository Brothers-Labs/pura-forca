import { AppError } from '@/core/errors/app-error';

import { productQuerySchema, type Product, type ProductQuery } from '../models/product.schema';
import type { Review, ReviewSummary } from '../models/review.schema';
import type { ProductListResult, ProductRepository } from '../repositories/product.repository';

const RELATED_PRODUCTS_LIMIT = 5;

export function summarizeReviews(reviews: readonly Review[]): ReviewSummary | null {
  if (reviews.length === 0) return null;
  const total = reviews.reduce((sum, review) => sum + review.rating, 0);
  return {
    averageRating: Math.round((total / reviews.length) * 10) / 10,
    totalReviews: reviews.length,
  };
}

export interface ProductService {
  list(query: ProductQuery, signal?: AbortSignal): Promise<ProductListResult>;
  getBySlug(slug: string): Promise<Product>;
  listRelated(productId: string): Promise<readonly Product[]>;
  getReviews(
    productId: string,
  ): Promise<{ reviews: readonly Review[]; summary: ReviewSummary | null }>;
}

export function createProductService(repository: ProductRepository): ProductService {
  return {
    list: async (query, signal) => {
      const parsed = productQuerySchema.safeParse(query);
      if (!parsed.success) throw new AppError('VALIDATION_FAILED', 'Filtros inválidos.');
      return repository.list(parsed.data, signal);
    },
    getBySlug: (slug) => repository.getBySlug(slug.trim().toLowerCase()),
    listRelated: (productId) => repository.listRelated(productId, RELATED_PRODUCTS_LIMIT),
    getReviews: async (productId) => {
      const reviews = await repository.listReviews(productId);
      return { reviews, summary: summarizeReviews(reviews) };
    },
  };
}
