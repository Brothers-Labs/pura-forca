import { useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/core/api/query-keys';
import { useDependencies } from '@/core/providers/dependencies-context';
import { useSession } from '@/features/auth/hooks/use-auth';

/** WhatsApp orders the signed-in customer placed while signed in, newest first. */
export function useMyWhatsAppOrders() {
  const { whatsAppOrders } = useDependencies();
  const { isAuthenticated } = useSession();
  return useQuery({
    queryKey: queryKeys.account.whatsAppOrders,
    queryFn: () => whatsAppOrders.listMine(),
    enabled: isAuthenticated,
  });
}
