import { keepPreviousData, queryOptions, useMutation, useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/core/api/query-keys';
import { useDependencies } from '@/core/providers/dependencies-context';

import type { ProductQuery } from '../models/product.schema';
import type { StockAlertRequestInput } from '../models/stock-alert.schema';
import type { ProductService } from '../services/product.service';

/** Shared by the hooks and the build-time prefetch so both address the same cache entries. */
export const productQueries = {
  list: (products: ProductService, query: ProductQuery) =>
    queryOptions({
      queryKey: queryKeys.products.list(query),
      queryFn: ({ signal }) => products.list(query, signal),
    }),
  detail: (products: ProductService, slug: string) =>
    queryOptions({
      queryKey: queryKeys.products.detail(slug),
      queryFn: () => products.getBySlug(slug),
    }),
  related: (products: ProductService, productId: string) =>
    queryOptions({
      queryKey: queryKeys.products.related(productId),
      queryFn: () => products.listRelated(productId),
    }),
  reviews: (products: ProductService, productId: string) =>
    queryOptions({
      queryKey: queryKeys.products.reviews(productId),
      queryFn: () => products.getReviews(productId),
    }),
};

export function useProductList(query: ProductQuery, isEnabled = true) {
  const { products } = useDependencies();
  return useQuery({
    ...productQueries.list(products, query),
    placeholderData: keepPreviousData,
    enabled: isEnabled,
  });
}

export function useProduct(slug: string) {
  const { products } = useDependencies();
  return useQuery({ ...productQueries.detail(products, slug), enabled: slug.length > 0 });
}

export function useRelatedProducts(productId: string | undefined) {
  const { products } = useDependencies();
  return useQuery({
    ...productQueries.related(products, productId ?? ''),
    enabled: Boolean(productId),
  });
}

export function useProductReviews(productId: string | undefined) {
  const { products } = useDependencies();
  return useQuery({
    ...productQueries.reviews(products, productId ?? ''),
    enabled: Boolean(productId),
  });
}

export function useStockAlertSubscription() {
  const { stockAlerts } = useDependencies();
  return useMutation({
    mutationFn: (request: StockAlertRequestInput) => stockAlerts.subscribe(request),
  });
}
