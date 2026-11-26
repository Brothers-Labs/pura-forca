import { useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/core/api/query-keys';
import { useDependencies } from '@/core/providers/dependencies-context';

export function usePaymentMethods() {
  const { payments } = useDependencies();
  return useQuery({ queryKey: queryKeys.paymentMethods, queryFn: () => payments.listMethods() });
}
