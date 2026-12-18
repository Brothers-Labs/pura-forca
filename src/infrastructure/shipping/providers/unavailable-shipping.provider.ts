import { AppError } from '@/core/errors/app-error';
import type {
  AddressLookupAdapter,
  ShippingProvider,
} from '@/features/shipping/repositories/shipping-provider';

async function rejectShipping(): Promise<never> {
  throw new AppError('NOT_IMPLEMENTED', 'Consulta de frete e entrega indisponível neste momento.');
}

export const unavailableShippingProvider: ShippingProvider = {
  name: 'unavailable',
  quote: rejectShipping,
  track: rejectShipping,
};

export const unavailableAddressLookup: AddressLookupAdapter = {
  async lookup() {
    throw new AppError('NOT_IMPLEMENTED', 'Consulta automática de CEP indisponível neste momento.');
  },
};
