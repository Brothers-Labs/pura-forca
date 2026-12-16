import type { WhatsAppOrder, WhatsAppOrderRequest } from '../models/whatsapp-order.schema';

export interface WhatsAppOrderRepository {
  /**
   * Mirrors POST /whatsapp-orders. The server re-prices the items from the catalog, re-validates
   * the coupon for the WhatsApp channel and registers the order idempotently.
   */
  create(request: WhatsAppOrderRequest): Promise<WhatsAppOrder>;
  /**
   * Mirrors GET /customers/me/whatsapp-orders: the orders placed while signed in, newest first.
   * Orders placed as a visitor are never listed, even with the account e-mail.
   */
  listMine(): Promise<readonly WhatsAppOrder[]>;
}
