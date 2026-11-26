import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/core/api/query-keys';
import { useDependencies } from '@/core/providers/dependencies-context';

import type { ProductQuery } from '../models/product.schema';

export function useProductList(query: ProductQuery, isEnabled = true) {
  const { products } = useDependencies();
  return useQuery({
    queryKey: queryKeys.products.list(query),
    queryFn: ({ signal }) => products.list(query, signal),
    placeholderData: keepPreviousData,
    enabled: isEnabled,
  });
}

export function useProduct(slug: string) {
  const { products } = useDependencies();
  return useQuery({
    queryKey: queryKeys.products.detail(slug),
    queryFn: () => products.getBySlug(slug),
    enabled: slug.length > 0,
  });
}

export function useRelatedProducts(productId: string | undefined) {
  const { products } = useDependencies();
  return useQuery({
    queryKey: queryKeys.products.related(productId ?? ''),
    queryFn: () => products.listRelated(productId ?? ''),
    enabled: Boolean(productId),
  });
}

export function useProductReviews(productId: string | undefined) {
  const { products } = useDependencies();
  return useQuery({
    queryKey: queryKeys.products.reviews(productId ?? ''),
    queryFn: () => products.getReviews(productId ?? ''),
    enabled: Boolean(productId),
  });
}
