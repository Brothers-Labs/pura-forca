import type { Order } from '@/features/orders/models/order.schema';
import { parseOrThrow } from '@/shared/utils/validation';

import { checkoutRequestSchema, type CheckoutRequestInput } from '../models/checkout.schema';
import type { CheckoutRepository } from '../repositories/checkout.repository';

export interface CheckoutService {
  confirm(input: CheckoutRequestInput): Promise<Order>;
}

/**
 * Validates the request and collapses concurrent submissions carrying the same
 * idempotency key into a single call, protecting against double clicks.
 */
export function createCheckoutService(repository: CheckoutRepository): CheckoutService {
  const inFlight = new Map<string, Promise<Order>>();

  return {
    confirm: async (input) => {
      const request = parseOrThrow(checkoutRequestSchema, input);
      const key = request.idempotencyKey;
      const pending = inFlight.get(key);
      if (pending) return pending;

      const confirmation = repository.confirm(request).finally(() => inFlight.delete(key));
      inFlight.set(key, confirmation);
      return confirmation;
    },
  };
}
