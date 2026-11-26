import { useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/core/api/query-keys';
import { useDependencies } from '@/core/providers/dependencies-context';

const CATALOG_STALE_TIME_IN_MS = 5 * 60_000;

export function useCategoryTree() {
  const { catalog } = useDependencies();
  return useQuery({
    queryKey: queryKeys.categories,
    queryFn: () => catalog.getCategoryTree(),
    staleTime: CATALOG_STALE_TIME_IN_MS,
  });
}

export function useBrands() {
  const { catalog } = useDependencies();
  return useQuery({
    queryKey: queryKeys.brands,
    queryFn: () => catalog.listBrands(),
    staleTime: CATALOG_STALE_TIME_IN_MS,
  });
}
