import type { AdminResource } from '@/features/admin/repositories/admin.repository';
import type { SalesChannel } from '@/features/coupons/models/coupon.schema';
import type { ProductQuery } from '@/features/products/models/product.schema';

/** Centralized query keys keep cache invalidation consistent across features. */
export const queryKeys = {
  storeSettings: ['store', 'settings'] as const,
  navigation: ['store', 'navigation'] as const,
  faq: ['store', 'faq'] as const,
  institutionalPage: (slug: string) => ['store', 'page', slug] as const,
  whatsAppChannels: ['store', 'whatsapp-channels'] as const,
  home: ['home'] as const,
  categories: ['catalog', 'categories'] as const,
  brands: ['catalog', 'brands'] as const,
  manufacturers: ['catalog', 'manufacturers'] as const,
  products: {
    all: ['products'] as const,
    list: (query: ProductQuery) => ['products', 'list', query] as const,
    detail: (slug: string) => ['products', 'detail', slug] as const,
    related: (productId: string) => ['products', 'related', productId] as const,
    reviews: (productId: string) => ['products', 'reviews', productId] as const,
  },
  coupon: (code: string, signature: string, channel: SalesChannel) =>
    ['coupon', code, signature, channel] as const,
  paymentMethods: ['payments', 'methods'] as const,
  account: {
    all: ['account'] as const,
    profile: ['account', 'profile'] as const,
    addresses: ['account', 'addresses'] as const,
    orders: ['account', 'orders'] as const,
    order: (orderId: string) => ['account', 'orders', orderId] as const,
    whatsAppOrders: ['account', 'whatsapp-orders'] as const,
  },
  partner: {
    all: ['partner'] as const,
    profile: ['partner', 'profile'] as const,
    dashboard: ['partner', 'dashboard'] as const,
    coupons: ['partner', 'coupons'] as const,
    commissions: ['partner', 'commissions'] as const,
    transactions: ['partner', 'transactions'] as const,
    benefitRequests: ['partner', 'benefit-requests'] as const,
  },
  admin: {
    all: ['admin'] as const,
    dashboard: ['admin', 'dashboard'] as const,
    resource: (resource: AdminResource) => ['admin', 'resource', resource] as const,
    orders: ['admin', 'orders'] as const,
    customers: ['admin', 'customers'] as const,
    commissions: ['admin', 'commissions'] as const,
    whatsAppOrders: ['admin', 'whatsapp-orders'] as const,
    settings: ['admin', 'settings'] as const,
  },
} as const;
