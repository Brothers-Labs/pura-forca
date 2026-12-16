import type { WhatsAppOrder, WhatsAppOrderRequest } from '../models/whatsapp-order.schema';

export interface WhatsAppOrderRepository {
  /**
   * Mirrors POST /whatsapp-orders. The server re-prices the items from the catalog, re-validates
   * the coupon for the WhatsApp channel and registers the order idempotently.
   */
  create(request: WhatsAppOrderRequest): Promise<WhatsAppOrder>;
}
