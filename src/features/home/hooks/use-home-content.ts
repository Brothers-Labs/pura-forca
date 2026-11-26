import { useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/core/api/query-keys';
import { useDependencies } from '@/core/providers/dependencies-context';

export function useHomeContent() {
  const { home } = useDependencies();
  return useQuery({ queryKey: queryKeys.home, queryFn: () => home.getHomeContent() });
}
