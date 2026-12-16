import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useMemo } from 'react';

import { useIsHydrated } from '@/shared/hooks/use-is-hydrated';

import {
  parseTableParams,
  toTableParams,
  type TableUrlParams,
  type TableUrlState,
} from '../utils/table-url-state';

/** The URL is the single source of truth for an admin list's search, sort, page and filter. */
export function useTableUrlState() {
  const params = useLocalSearchParams();
  const isHydrated = useIsHydrated();
  // The static page is prerendered without a query, so the URL is applied after hydration.
  const serialized = isHydrated ? JSON.stringify(params) : '{}';
  const state = useMemo(
    () => parseTableParams(JSON.parse(serialized) as TableUrlParams),
    [serialized],
  );

  const updateState = useCallback(
    (changes: Partial<TableUrlState>) => router.setParams(toTableParams({ ...state, ...changes })),
    [state],
  );

  return { state, updateState };
}
