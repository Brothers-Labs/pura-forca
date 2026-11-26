import { queryOptions, useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/core/api/query-keys';
import { useDependencies } from '@/core/providers/dependencies-context';

import type { CatalogService } from '../services/catalog.service';

const CATALOG_STALE_TIME_IN_MS = 5 * 60_000;

/** Shared by the hooks and the build-time prefetch so both address the same cache entries. */
export const catalogQueries = {
  categoryTree: (catalog: CatalogService) =>
    queryOptions({
      queryKey: queryKeys.categories,
      queryFn: () => catalog.getCategoryTree(),
      staleTime: CATALOG_STALE_TIME_IN_MS,
    }),
  brands: (catalog: CatalogService) =>
    queryOptions({
      queryKey: queryKeys.brands,
      queryFn: () => catalog.listBrands(),
      staleTime: CATALOG_STALE_TIME_IN_MS,
    }),
};

export function useCategoryTree() {
  const { catalog } = useDependencies();
  return useQuery(catalogQueries.categoryTree(catalog));
}

export function useBrands() {
  const { catalog } = useDependencies();
  return useQuery(catalogQueries.brands(catalog));
}
