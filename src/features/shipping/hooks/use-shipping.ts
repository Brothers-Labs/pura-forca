import { useMutation } from '@tanstack/react-query';

import { useDependencies } from '@/core/providers/dependencies-context';

import type { ShippingQuoteItem } from '../services/shipping.service';

export function useShippingQuote() {
  const { shipping } = useDependencies();
  return useMutation({
    mutationFn: ({
      postalCode,
      items,
    }: {
      postalCode: string;
      items: readonly ShippingQuoteItem[];
    }) => shipping.quote(postalCode, items),
  });
}

export function useAddressLookup() {
  const { shipping } = useDependencies();
  return useMutation({ mutationFn: (postalCode: string) => shipping.lookupAddress(postalCode) });
}
