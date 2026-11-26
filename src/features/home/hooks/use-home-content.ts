import { queryOptions, useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/core/api/query-keys';
import { useDependencies } from '@/core/providers/dependencies-context';

import type { HomeService } from '../services/home.service';

/** Shared by the hook and the build-time prefetch so both address the same cache entry. */
export const homeQueries = {
  content: (home: HomeService) =>
    queryOptions({ queryKey: queryKeys.home, queryFn: () => home.getHomeContent() }),
};

export function useHomeContent() {
  const { home } = useDependencies();
  return useQuery(homeQueries.content(home));
}
