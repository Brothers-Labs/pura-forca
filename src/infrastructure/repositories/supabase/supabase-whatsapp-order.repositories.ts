import type { HttpClient } from '@/core/api/http-client';
import type { AdminDashboardSummary } from '@/features/admin/repositories/admin.repository';
import type {
  WhatsAppOrderRequest,
  WhatsAppOrderStatus,
} from '@/features/checkout/models/whatsapp-order.schema';
import type { WhatsAppOrderRepository } from '@/features/checkout/repositories/whatsapp-order.repository';
import { summarizeWhatsAppOrders } from '@/features/checkout/utils/whatsapp-order-lifecycle';
import {
  buildCustomerDirectory,
  countCustomers,
} from '@/features/customers/utils/customer-directory';
import { HttpAdminRepository } from '@/infrastructure/repositories/http/http-admin.repository';
import {
  toCustomerAccount,
  toCustomerContact,
} from '@/infrastructure/supabase/mappers/account.mapper';
import { toProductInventory } from '@/infrastructure/supabase/mappers/product.mapper';
import {
  toWhatsAppOrder,
  WHATSAPP_ORDER_SELECT,
} from '@/infrastructure/supabase/mappers/whatsapp-order.mapper';
import type { PuraForcaSupabaseClient } from '@/infrastructure/supabase/supabase-client';
import { unwrap } from '@/infrastructure/supabase/supabase-errors';

import type { SupabaseAccountReader } from './supabase-account.repositories';

/**
 * Registers WhatsApp orders through `create_whatsapp_order`, which re-prices the items and
 * re-validates the coupon in the database (supabase/migrations/20261216000000_whatsapp_orders.sql).
 */
export class SupabaseWhatsAppOrderRepository implements WhatsAppOrderRepository {
  constructor(
    private readonly client: PuraForcaSupabaseClient,
    private readonly accounts: SupabaseAccountReader,
  ) {}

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

  async listMine() {
    const user = await this.accounts.requireUser();
    // RLS already limits customers to their own orders; the filter keeps an admin's list personal.
    const rows = unwrap(
      await this.client
        .from('whatsapp_orders')
        .select(WHATSAPP_ORDER_SELECT)
        .eq('customer_id', user.id)
        .order('order_number', { ascending: false }),
    );
    return rows.map(toWhatsAppOrder);
  }
}

/**
 * Admin repository for Supabase mode: the dashboard, WhatsApp orders and customers are served by
 * the database (RLS and the functions restrict them to admins); every other admin endpoint keeps
 * the REST contract until it is migrated.
 */
export class SupabaseAdminRepository extends HttpAdminRepository {
  constructor(
    http: HttpClient,
    private readonly client: PuraForcaSupabaseClient,
  ) {
    super(http);
  }

  /** Online checkout and the partner program are not on Supabase yet, so their figures are null. */
  override async getDashboard(): Promise<AdminDashboardSummary> {
    const [whatsAppOrders, products, accounts, contacts] = await Promise.all([
      this.listWhatsAppOrders(),
      this.client.from('products').select('active, product_variants(*, inventory(*))').then(unwrap),
      this.listCustomers(),
      this.listCustomerContacts(),
    ]);
    return {
      awaitingPaymentCount: null,
      lowStockCount: products.filter(
        (product) => toProductInventory(product.product_variants).status !== 'in_stock',
      ).length,
      activeProductsCount: products.filter((product) => product.active).length,
      customersCount: countCustomers(buildCustomerDirectory(accounts, contacts)),
      pendingCommissionsInCents: null,
      whatsApp: summarizeWhatsAppOrders(whatsAppOrders),
    };
  }

  override async listCustomers() {
    const rows = unwrap(await this.client.rpc('list_customer_accounts'));
    return rows.map(toCustomerAccount);
  }

  override async listCustomerContacts() {
    const rows = unwrap(
      await this.client
        .from('customer_contacts')
        .select('*')
        .order('last_whatsapp_order_at', { ascending: false, nullsFirst: false }),
    );
    return rows.map(toCustomerContact);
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
