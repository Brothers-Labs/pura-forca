import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useMemo } from 'react';

import { useIsHydrated } from '@/shared/hooks/use-is-hydrated';

import {
  defaultCatalogFilters,
  parseCatalogParams,
  toCatalogParams,
  type CatalogFilters,
} from '../utils/catalog-url-state';

/** URL is the single source of truth for catalog filters (shareable, survives reloads). */
export function useCatalogFilters() {
  const params = useLocalSearchParams<Record<string, string>>();
  const isHydrated = useIsHydrated();
  // The static page is prerendered without a query, so filters are applied after hydration.
  const serialized = isHydrated ? JSON.stringify(params) : '{}';
  const filters = useMemo(
    () => parseCatalogParams(JSON.parse(serialized) as Record<string, string>),
    [serialized],
  );

  const setFilters = useCallback((next: CatalogFilters) => {
    router.setParams(toCatalogParams(next));
  }, []);

  const clearFilters = useCallback(
    () => router.setParams(toCatalogParams({ ...defaultCatalogFilters, sort: filters.sort })),
    [filters.sort],
  );

  return { filters, setFilters, clearFilters };
}
