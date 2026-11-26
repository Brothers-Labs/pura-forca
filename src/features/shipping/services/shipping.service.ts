import { AppError } from '@/core/errors/app-error';
import { isValidPostalCode, onlyDigits } from '@/shared/utils/document';

import type { AddressLookup, ShipmentTracking, ShippingQuote } from '../models/shipping.schema';
import type { AddressLookupAdapter, ShippingProvider } from '../repositories/shipping-provider';

export interface ShippingQuoteItem {
  readonly productId: string;
  readonly variantId: string | null;
  readonly quantity: number;
}

export interface ShippingService {
  quote(postalCode: string, items: readonly ShippingQuoteItem[]): Promise<ShippingQuote>;
  lookupAddress(postalCode: string): Promise<AddressLookup | null>;
  track(orderId: string): Promise<ShipmentTracking>;
}

function assertPostalCode(postalCode: string): string {
  if (!isValidPostalCode(postalCode)) {
    throw new AppError('VALIDATION_FAILED', 'Informe um CEP válido com 8 dígitos.');
  }
  return onlyDigits(postalCode);
}

export function createShippingService(
  provider: ShippingProvider,
  addressLookup: AddressLookupAdapter,
): ShippingService {
  return {
    quote: async (postalCode, items) => {
      if (items.length === 0) throw new AppError('VALIDATION_FAILED', 'O carrinho está vazio.');
      return provider.quote({
        postalCode: assertPostalCode(postalCode),
        items: items.map((item) => ({
          productId: item.productId,
          variantId: item.variantId ?? undefined,
          quantity: item.quantity,
        })),
      });
    },
    lookupAddress: async (postalCode) => addressLookup.lookup(assertPostalCode(postalCode)),
    track: (orderId) => provider.track(orderId),
  };
}
