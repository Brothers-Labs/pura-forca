import type { Brand, Category, Manufacturer } from '@/features/catalog/models/catalog.schema';
import type {
  WhatsAppOrder,
  WhatsAppOrderStatus,
} from '@/features/checkout/models/whatsapp-order.schema';
import type { WhatsAppOrdersSummary } from '@/features/checkout/utils/whatsapp-order-lifecycle';
import type { Coupon } from '@/features/coupons/models/coupon.schema';
import type { Customer, CustomerContact } from '@/features/customers/models/customer.schema';
import type { Banner, Benefit, HomeSection } from '@/features/home/models/home.schema';
import type { Order, OrderStatus } from '@/features/orders/models/order.schema';
import type {
  CommissionStatus,
  Partner,
  PartnerCommission,
} from '@/features/partners/models/partner.schema';
import type { ProductRecord } from '@/features/products/models/product.schema';
import type { Promotion } from '@/features/products/models/promotion.schema';
import type { StoreSettings, WhatsAppChannel } from '@/features/store/models/store-settings.schema';

/** CRUD contract shared by every administrative resource (/admin/<resource>). */
export interface AdminCollectionRepository<TEntity extends { readonly id: string }> {
  list(): Promise<readonly TEntity[]>;
  save(entity: TEntity): Promise<TEntity>;
  remove(id: string): Promise<void>;
}

export interface AdminEntityMap {
  readonly products: ProductRecord;
  readonly categories: Category;
  readonly brands: Brand;
  readonly manufacturers: Manufacturer;
  readonly banners: Banner;
  readonly benefits: Benefit;
  readonly homeSections: HomeSection;
  readonly coupons: Coupon;
  readonly promotions: Promotion;
  readonly partners: Partner;
  readonly whatsAppChannels: WhatsAppChannel;
}

export type AdminResource = keyof AdminEntityMap;

/** Current state of the store; sales of a period come from the order listings instead. */
export interface AdminDashboardSummary {
  /** Null when the data source has no online checkout. */
  readonly awaitingPaymentCount: number | null;
  readonly lowStockCount: number;
  readonly activeProductsCount: number;
  /** Customer accounts plus people known only from WhatsApp orders. */
  readonly customersCount: number;
  /** Null when the data source has no partner program. */
  readonly pendingCommissionsInCents: number | null;
  readonly whatsApp: WhatsAppOrdersSummary;
}

export interface AdminRepository {
  readonly collections: {
    readonly [Resource in AdminResource]: AdminCollectionRepository<AdminEntityMap[Resource]>;
  };
  getDashboard(): Promise<AdminDashboardSummary>;
  listOrders(): Promise<readonly Order[]>;
  updateOrderStatus(orderId: string, status: OrderStatus, note: string | null): Promise<Order>;
  listWhatsAppOrders(): Promise<readonly WhatsAppOrder[]>;
  updateWhatsAppOrderStatus(
    whatsAppOrderId: string,
    status: WhatsAppOrderStatus,
  ): Promise<WhatsAppOrder>;
  /** Storefront accounts. */
  listCustomers(): Promise<readonly Customer[]>;
  /** People who placed WhatsApp orders, registered by the backend when each order arrives. */
  listCustomerContacts(): Promise<readonly CustomerContact[]>;
  listCommissions(): Promise<readonly PartnerCommission[]>;
  updateCommissionStatus(
    commissionId: string,
    status: CommissionStatus,
  ): Promise<PartnerCommission>;
  getSettings(): Promise<StoreSettings>;
  saveSettings(settings: StoreSettings): Promise<StoreSettings>;
  /** Mock mode only: restores bundled seeds. */
  resetDemoData(): Promise<void>;
}
