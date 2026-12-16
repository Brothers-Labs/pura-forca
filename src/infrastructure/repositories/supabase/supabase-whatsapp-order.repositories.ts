import type { HttpClient } from '@/core/api/http-client';
import type {
  WhatsAppOrderRequest,
  WhatsAppOrderStatus,
} from '@/features/checkout/models/whatsapp-order.schema';
import type { WhatsAppOrderRepository } from '@/features/checkout/repositories/whatsapp-order.repository';
import { HttpAdminRepository } from '@/infrastructure/repositories/http/http-admin.repository';
import {
  toWhatsAppOrder,
  WHATSAPP_ORDER_SELECT,
} from '@/infrastructure/supabase/mappers/whatsapp-order.mapper';
import type { PuraForcaSupabaseClient } from '@/infrastructure/supabase/supabase-client';
import { unwrap } from '@/infrastructure/supabase/supabase-errors';

/**
 * Registers WhatsApp orders through `create_whatsapp_order`, which re-prices the items and
 * re-validates the coupon in the database (supabase/migrations/20261216000000_whatsapp_orders.sql).
 */
export class SupabaseWhatsAppOrderRepository implements WhatsAppOrderRepository {
  constructor(private readonly client: PuraForcaSupabaseClient) {}

  async create(request: WhatsAppOrderRequest) {
    const { customer } = request;
    const data = unwrap(
      await this.client.rpc('create_whatsapp_order', {
        p_idempotency_key: request.idempotencyKey,
        p_channel_id: request.channelId,
        p_customer: {
          name: customer.name,
          email: customer.email,
          phone: customer.phone,
          cpf: customer.cpf,
        },
        p_items: request.items.map(({ productId, variantId, quantity }) => ({
          productId,
          variantId,
          quantity,
        })),
        p_coupon_code: request.couponCode,
      }),
    );
    return toWhatsAppOrder(data);
  }
}

/**
 * Admin repository for Supabase mode: WhatsApp orders are served by the database (RLS restricts
 * them to admins); every other admin endpoint keeps the REST contract until it is migrated.
 */
export class SupabaseAdminRepository extends HttpAdminRepository {
  constructor(
    http: HttpClient,
    private readonly client: PuraForcaSupabaseClient,
  ) {
    super(http);
  }

  override async listWhatsAppOrders() {
    // Expiring first keeps the list consistent even when no scheduled job is configured.
    unwrap(await this.client.rpc('expire_stale_whatsapp_orders'));
    const rows = unwrap(
      await this.client
        .from('whatsapp_orders')
        .select(WHATSAPP_ORDER_SELECT)
        .order('order_number', { ascending: false }),
    );
    return rows.map(toWhatsAppOrder);
  }

  override async updateWhatsAppOrderStatus(whatsAppOrderId: string, status: WhatsAppOrderStatus) {
    const data = unwrap(
      await this.client.rpc('update_whatsapp_order_status', {
        p_order_id: whatsAppOrderId,
        p_status: status,
      }),
    );
    return toWhatsAppOrder(data);
  }
}
