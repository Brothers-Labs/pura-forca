import { useMutation, useQueryClient } from '@tanstack/react-query';

import { queryKeys } from '@/core/api/query-keys';
import { useDependencies } from '@/core/providers/dependencies-context';
import { useCartStore } from '@/features/cart/store/cart.store';

import type { CheckoutRequestInput } from '../models/checkout.schema';

export function useConfirmCheckout() {
  const { checkout } = useDependencies();
  const queryClient = useQueryClient();
  const clearCart = useCartStore((state) => state.clear);

  return useMutation({
    mutationFn: (request: CheckoutRequestInput) => checkout.confirm(request),
    onSuccess: (order) => {
      queryClient.setQueryData(queryKeys.account.order(order.id), order);
      void queryClient.invalidateQueries({ queryKey: queryKeys.account.orders });
      // Stock changed: product data must be refetched.
      void queryClient.invalidateQueries({ queryKey: queryKeys.products.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.home });
      clearCart();
    },
  });
}
