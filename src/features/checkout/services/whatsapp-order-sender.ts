import { AppError } from '@/core/errors/app-error';

import type { WhatsAppOrder, WhatsAppOrderRequest } from '../models/whatsapp-order.schema';
import { buildRegisteredWhatsAppOrderMessage, buildWhatsAppUrl } from '../utils/whatsapp-order';

type OrderDetails = Omit<WhatsAppOrderRequest, 'idempotencyKey'>;

interface SenderDependencies {
  readonly create: (request: WhatsAppOrderRequest) => Promise<WhatsAppOrder>;
  readonly openUrl: (url: string) => Promise<unknown>;
  readonly generateId: () => string;
}

export interface WhatsAppOrderSender {
  send(details: OrderDetails): Promise<WhatsAppOrder>;
}

/**
 * A conversation opens only after the backend confirms the order. Every attempt reads the
 * registered snapshot again; retries reuse its key even if the first response was lost.
 */
export function createWhatsAppOrderSender({
  create,
  openUrl,
  generateId,
}: SenderDependencies): WhatsAppOrderSender {
  const keys = new Map<string, string>();
  const inFlight = new Map<string, Promise<WhatsAppOrder>>();

  return {
    send(details) {
      const signature = JSON.stringify(details);
      const pending = inFlight.get(signature);
      if (pending) return pending;
      const idempotencyKey = keys.get(signature) ?? generateId();
      keys.set(signature, idempotencyKey);

      const attempt = (async () => {
        const order = await create({ ...details, idempotencyKey });
        const message = buildRegisteredWhatsAppOrderMessage(order);
        // Message construction already rejects legacy responses lacking server context.
        if (!order.messageContext) throw new AppError('INVALID_RESPONSE');
        try {
          await openUrl(buildWhatsAppUrl(order.messageContext.phoneNumber, message));
        } catch (cause) {
          throw new AppError('UNKNOWN', 'Não foi possível abrir o WhatsApp. Tente novamente.', {
            cause,
          });
        }
        return order;
      })().finally(() => inFlight.delete(signature));
      inFlight.set(signature, attempt);
      return attempt;
    },
  };
}
