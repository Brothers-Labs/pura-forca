import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { queryKeys } from '@/core/api/query-keys';
import { useDependencies } from '@/core/providers/dependencies-context';
import { useSession } from '@/features/auth/hooks/use-auth';
import { useCartStore } from '@/features/cart/store/cart.store';

import type { Order } from '../models/order.schema';

/** Online checkout orders; never requested from a data source without online checkout. */
export function useMyOrders() {
  const { orders, capabilities } = useDependencies();
  const { isAuthenticated } = useSession();
  return useQuery({
    queryKey: queryKeys.account.orders,
    queryFn: () => orders.listMine(),
    enabled: isAuthenticated && capabilities.onlineCheckout,
  });
}

export function useOrder(orderId: string) {
  const { orders } = useDependencies();
  const { isAuthenticated } = useSession();
  return useQuery({
    queryKey: queryKeys.account.order(orderId),
    queryFn: () => orders.getById(orderId),
    enabled: orderId.length > 0 && isAuthenticated,
  });
}

export function useTrackOrder() {
  const { orders } = useDependencies();
  return useMutation({ mutationFn: (input: unknown) => orders.track(input) });
}

export function useReorder() {
  const { orders } = useDependencies();
  const addItem = useCartStore((state) => state.addItem);
  return useMutation({
    mutationFn: (order: Order) => orders.planReorder(order),
    onSuccess: (plan) => {
      plan.available.forEach((line) => addItem(line.item, line.quantity));
    },
  });
}

export function useSimulatePaymentConfirmation() {
  const { demoTools } = useDependencies();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (orderId: string) => {
      if (!demoTools) throw new Error('Demo tools are only available in mock mode.');
      return demoTools.simulatePaymentConfirmation(orderId);
    },
    onSuccess: (order) => {
      queryClient.setQueryData(queryKeys.account.order(order.id), order);
      void queryClient.invalidateQueries({ queryKey: queryKeys.account.orders });
    },
  });
}
