import type { DataSource } from './env';

/**
 * What the configured data source can actually serve. Supabase is adopted domain by domain:
 * until a domain has its backend there, the app hides it instead of calling a REST API that does
 * not exist. Mock and REST modes serve every domain.
 */
export interface BackendCapabilities {
  /** Card, Pix and boleto checkout, plus the order history and tracking that come from it. */
  readonly onlineCheckout: boolean;
  readonly coupons: boolean;
  readonly shippingQuotes: boolean;
  /** Address autofill from the postal code. */
  readonly addressLookup: boolean;
  /** "Notify me" requests for products out of stock. */
  readonly stockAlerts: boolean;
  /** Partner program application and portal. */
  readonly partnerProgram: boolean;
  /** Admin pages the data source backs, in menu order. */
  readonly adminRoutes: 'all' | readonly string[];
}

export type BackendFeature = Exclude<keyof BackendCapabilities, 'adminRoutes'>;

const ADMIN_ROOT = '/admin';

const FULL_CAPABILITIES: BackendCapabilities = {
  onlineCheckout: true,
  coupons: true,
  shippingQuotes: true,
  addressLookup: true,
  stockAlerts: true,
  partnerProgram: true,
  adminRoutes: 'all',
};

/** Storefront, account, WhatsApp orders and customers: the domains already served by Supabase. */
const SUPABASE_CAPABILITIES: BackendCapabilities = {
  onlineCheckout: false,
  coupons: false,
  shippingQuotes: false,
  addressLookup: false,
  stockAlerts: false,
  partnerProgram: false,
  adminRoutes: ['/admin', '/admin/pedidos-whatsapp', '/admin/clientes'],
};

/**
 * Pages that exist only for a feature; any path below them requires it too. "Meus pedidos"
 * (/minha-conta/pedidos) is not here: it also lists the WhatsApp orders.
 */
const FEATURE_ROUTES: readonly { readonly path: string; readonly feature: BackendFeature }[] = [
  { path: '/pedidos', feature: 'onlineCheckout' },
  { path: '/parceiros', feature: 'partnerProgram' },
];

export function resolveBackendCapabilities(dataSource: DataSource): BackendCapabilities {
  return dataSource === 'supabase' ? SUPABASE_CAPABILITIES : FULL_CAPABILITIES;
}

function isWithin(pathname: string, path: string): boolean {
  return pathname === path || pathname.startsWith(`${path}/`);
}

export function isAdminRouteAvailable(
  capabilities: BackendCapabilities,
  pathname: string,
): boolean {
  return capabilities.adminRoutes === 'all' || capabilities.adminRoutes.includes(pathname);
}

/** Where administrators land: the dashboard, or the first page the data source backs. */
export function getAdminHomeRoute(capabilities: BackendCapabilities): string {
  if (capabilities.adminRoutes === 'all') return ADMIN_ROOT;
  return capabilities.adminRoutes[0] ?? '/';
}

/** Whether a link may be offered: pages of a missing feature are left out of every menu. */
export function isRouteAvailable(capabilities: BackendCapabilities, href: string): boolean {
  const [pathname = href] = href.split(/[?#]/);
  if (isWithin(pathname, ADMIN_ROOT)) return isAdminRouteAvailable(capabilities, pathname);
  const requirement = FEATURE_ROUTES.find((route) => isWithin(pathname, route.path));
  return requirement ? capabilities[requirement.feature] : true;
}
