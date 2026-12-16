import { z } from 'zod';

import { dataResponseSchema } from '@/core/api/api-contracts';
import type { HttpClient } from '@/core/api/http-client';
import { AppError } from '@/core/errors/app-error';
import { adminResourceSchemas } from '@/features/admin/models/admin-resources';
import type {
  AdminCollectionRepository,
  AdminDashboardSummary,
  AdminEntityMap,
  AdminRepository,
  AdminResource,
} from '@/features/admin/repositories/admin.repository';
import {
  whatsAppOrderSchema,
  type WhatsAppOrderStatus,
} from '@/features/checkout/models/whatsapp-order.schema';
import { customerContactSchema, customerSchema } from '@/features/customers/models/customer.schema';
import { orderSchema, type OrderStatus } from '@/features/orders/models/order.schema';
import {
  partnerCommissionSchema,
  type CommissionStatus,
} from '@/features/partners/models/partner.schema';
import {
  storeSettingsSchema,
  type StoreSettings,
} from '@/features/store/models/store-settings.schema';

const resourcePaths: Readonly<Record<AdminResource, string>> = {
  products: 'products',
  categories: 'categories',
  brands: 'brands',
  manufacturers: 'manufacturers',
  banners: 'banners',
  benefits: 'benefits',
  homeSections: 'home-sections',
  coupons: 'coupons',
  promotions: 'promotions',
  partners: 'partners',
  whatsAppChannels: 'whatsapp-channels',
};

class HttpAdminCollection<Resource extends AdminResource> implements AdminCollectionRepository<
  AdminEntityMap[Resource]
> {
  private readonly basePath: string;

  constructor(
    private readonly http: HttpClient,
    resource: Resource,
    private readonly schema: z.ZodType<AdminEntityMap[Resource]>,
  ) {
    this.basePath = `/admin/${resourcePaths[resource]}`;
  }

  async list() {
    const response = await this.http.request(this.basePath, {
      schema: dataResponseSchema(z.array(this.schema)),
    });
    return response.data;
  }

  async save(entity: AdminEntityMap[Resource]) {
    const response = await this.http.request(`${this.basePath}/${encodeURIComponent(entity.id)}`, {
      method: 'PUT',
      body: entity,
      schema: dataResponseSchema(this.schema),
    });
    return response.data;
  }

  async remove(id: string) {
    await this.http.request(`${this.basePath}/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      schema: z.unknown(),
    });
  }
}

const dashboardSchema = z.object({
  awaitingPaymentCount: z.number().int(),
  lowStockCount: z.number().int(),
  activeProductsCount: z.number().int(),
  customersCount: z.number().int(),
  pendingCommissionsInCents: z.number().int(),
  whatsApp: z.object({
    ordersCount: z.number().int(),
    openCount: z.number().int(),
    convertedCount: z.number().int(),
    conversionRatePercentage: z.number().nullable(),
    convertedRevenueInCents: z.number().int(),
    averageTicketInCents: z.number().int().nullable(),
  }),
});

export class HttpAdminRepository implements AdminRepository {
  readonly collections: AdminRepository['collections'];

  constructor(private readonly http: HttpClient) {
    const create = <Resource extends AdminResource>(resource: Resource) =>
      new HttpAdminCollection(http, resource, adminResourceSchemas[resource]);
    this.collections = {
      products: create('products'),
      categories: create('categories'),
      brands: create('brands'),
      manufacturers: create('manufacturers'),
      banners: create('banners'),
      benefits: create('benefits'),
      homeSections: create('homeSections'),
      coupons: create('coupons'),
      promotions: create('promotions'),
      partners: create('partners'),
      whatsAppChannels: create('whatsAppChannels'),
    };
  }

  async getDashboard(): Promise<AdminDashboardSummary> {
    const response = await this.http.request('/admin/dashboard', {
      schema: dataResponseSchema(dashboardSchema),
    });
    return response.data;
  }

  async listOrders() {
    const response = await this.http.request('/admin/orders', {
      schema: dataResponseSchema(z.array(orderSchema)),
    });
    return response.data;
  }

  async updateOrderStatus(orderId: string, status: OrderStatus, note: string | null) {
    const response = await this.http.request(
      `/admin/orders/${encodeURIComponent(orderId)}/status`,
      { method: 'PATCH', body: { status, note }, schema: dataResponseSchema(orderSchema) },
    );
    return response.data;
  }

  async listWhatsAppOrders() {
    const response = await this.http.request('/admin/whatsapp-orders', {
      schema: dataResponseSchema(z.array(whatsAppOrderSchema)),
    });
    return response.data;
  }

  async updateWhatsAppOrderStatus(whatsAppOrderId: string, status: WhatsAppOrderStatus) {
    const response = await this.http.request(
      `/admin/whatsapp-orders/${encodeURIComponent(whatsAppOrderId)}/status`,
      { method: 'PATCH', body: { status }, schema: dataResponseSchema(whatsAppOrderSchema) },
    );
    return response.data;
  }

  async listCustomers() {
    const response = await this.http.request('/admin/customers', {
      schema: dataResponseSchema(z.array(customerSchema)),
    });
    return response.data;
  }

  async listCustomerContacts() {
    const response = await this.http.request('/admin/customer-contacts', {
      schema: dataResponseSchema(z.array(customerContactSchema)),
    });
    return response.data;
  }

  async listCommissions() {
    const response = await this.http.request('/admin/commissions', {
      schema: dataResponseSchema(z.array(partnerCommissionSchema)),
    });
    return response.data;
  }

  async updateCommissionStatus(commissionId: string, status: CommissionStatus) {
    const response = await this.http.request(
      `/admin/commissions/${encodeURIComponent(commissionId)}/status`,
      { method: 'PATCH', body: { status }, schema: dataResponseSchema(partnerCommissionSchema) },
    );
    return response.data;
  }

  async getSettings() {
    const response = await this.http.request('/admin/settings', {
      schema: dataResponseSchema(storeSettingsSchema),
    });
    return response.data;
  }

  async saveSettings(settings: StoreSettings) {
    const response = await this.http.request('/admin/settings', {
      method: 'PUT',
      body: settings,
      schema: dataResponseSchema(storeSettingsSchema),
    });
    return response.data;
  }

  async resetDemoData() {
    throw new AppError(
      'NOT_IMPLEMENTED',
      'A restauração de dados existe apenas no modo demonstrativo.',
    );
  }
}
