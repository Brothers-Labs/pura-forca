import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { Href } from 'expo-router';

import { queryKeys } from '@/core/api/query-keys';
import { useDependencies } from '@/core/providers/dependencies-context';
import { useCartStore } from '@/features/cart/store/cart.store';

import type { CheckoutRequestInput } from '../models/checkout.schema';
import type { WhatsAppOrderRequestInput } from '../models/whatsapp-order.schema';

/**
 * Where "Comprar agora" leads. The store sells only through WhatsApp for now; when the online
 * checkout returns, restore: `capabilities.onlineCheckout ? '/checkout' : '/checkout/whatsapp'`.
 */
export function useCheckoutHref(): Href {
  return '/checkout/whatsapp';
}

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

/**
 * Registers the order sent through WhatsApp; the cart stays intact until the deal is closed. The
 * admin list and the customer's own orders show it next.
 */
export function useCreateWhatsAppOrder() {
  const { whatsAppOrders } = useDependencies();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (request: WhatsAppOrderRequestInput) => whatsAppOrders.create(request),
    onSuccess: () =>
      Promise.all(
        [queryKeys.admin.whatsAppOrders, queryKeys.account.whatsAppOrders].map((queryKey) =>
          queryClient.invalidateQueries({ queryKey }),
        ),
      ),
  });
}
