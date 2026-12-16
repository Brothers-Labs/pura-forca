import { parseOrThrow } from '@/shared/utils/validation';

import {
  whatsAppOrderRequestSchema,
  type WhatsAppOrder,
  type WhatsAppOrderRequestInput,
} from '../models/whatsapp-order.schema';
import type { WhatsAppOrderRepository } from '../repositories/whatsapp-order.repository';

export interface WhatsAppOrderService {
  create(input: WhatsAppOrderRequestInput): Promise<WhatsAppOrder>;
  listMine(): Promise<readonly WhatsAppOrder[]>;
}

/** Validates the request and collapses concurrent submissions with the same idempotency key. */
export function createWhatsAppOrderService(
  repository: WhatsAppOrderRepository,
): WhatsAppOrderService {
  const inFlight = new Map<string, Promise<WhatsAppOrder>>();

  return {
    create: async (input) => {
      const request = parseOrThrow(whatsAppOrderRequestSchema, input);
      const key = request.idempotencyKey;
      const pending = inFlight.get(key);
      if (pending) return pending;

      const creation = repository.create(request).finally(() => inFlight.delete(key));
      inFlight.set(key, creation);
      return creation;
    },
    listMine: () => repository.listMine(),
  };
}
