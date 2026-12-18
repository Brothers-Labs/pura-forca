import { createHttpClient, type HttpClient } from '@/core/api/http-client';
import { unavailableHttpClient } from '@/core/api/unavailable-http-client';
import {
  resolveBackendCapabilities,
  type BackendCapabilities,
} from '@/core/config/backend-capabilities';
import type { AppEnvironment } from '@/core/config/env';
import type { KeyValueStorage } from '@/core/storage/key-value-storage.types';
import { createMemoryStorage } from '@/core/storage/memory-storage';
import { createAdminService, type AdminService } from '@/features/admin/services/admin.service';
import type { AdminRepository } from '@/features/admin/repositories/admin.repository';
import type { AuthRepository } from '@/features/auth/repositories/auth.repository';
import { createAuthService, type AuthService } from '@/features/auth/services/auth.service';
import {
  getAccessToken,
  getCurrentUser,
  useAuthStore,
  whenAuthStoreHydrated,
} from '@/features/auth/store/auth.store';
import type { CatalogRepository } from '@/features/catalog/repositories/catalog.repository';
import {
  createCatalogService,
  type CatalogService,
} from '@/features/catalog/services/catalog.service';
import type { CheckoutRepository } from '@/features/checkout/repositories/checkout.repository';
import {
  createCartQuoteService,
  type CartQuoteService,
} from '@/features/cart/services/cart-quote.service';
import type { WhatsAppOrderRepository } from '@/features/checkout/repositories/whatsapp-order.repository';
import {
  createCheckoutService,
  type CheckoutService,
} from '@/features/checkout/services/checkout.service';
import {
  createWhatsAppOrderService,
  type WhatsAppOrderService,
} from '@/features/checkout/services/whatsapp-order.service';
import type { CouponRepository } from '@/features/coupons/repositories/coupon.repository';
import {
  createCouponService,
  type CouponService,
} from '@/features/coupons/services/coupon.service';
import type { CustomerRepository } from '@/features/customers/repositories/customer.repository';
import {
  createCustomerService,
  type CustomerService,
} from '@/features/customers/services/customer.service';
import type { HomeRepository } from '@/features/home/repositories/home.repository';
import { createHomeService, type HomeService } from '@/features/home/services/home.service';
import type { OrderRepository } from '@/features/orders/repositories/order.repository';
import { createOrderService, type OrderService } from '@/features/orders/services/order.service';
import type { PartnerRepository } from '@/features/partners/repositories/partner.repository';
import {
  createPartnerService,
  type PartnerService,
} from '@/features/partners/services/partner.service';
import {
  createPaymentService,
  type PaymentService,
} from '@/features/payments/services/payment.service';
import type { ProductRepository } from '@/features/products/repositories/product.repository';
import type { StockAlertRepository } from '@/features/products/repositories/stock-alert.repository';
import {
  createProductService,
  type ProductService,
} from '@/features/products/services/product.service';
import {
  createStockAlertService,
  type StockAlertService,
} from '@/features/products/services/stock-alert.service';
import {
  createShippingService,
  type ShippingService,
} from '@/features/shipping/services/shipping.service';
import type { StoreRepository } from '@/features/store/repositories/store.repository';
import { createStoreService, type StoreService } from '@/features/store/services/store.service';
import {
  HttpAddressLookupAdapter,
  MockAddressLookupAdapter,
} from '@/infrastructure/adapters/address-lookup.adapter';
import {
  mockCardTokenizer,
  unavailableCardTokenizer,
  type CardTokenizer,
} from '@/infrastructure/payments/card-tokenizer';
import { createPaymentProvider } from '@/infrastructure/payments/payment-provider.factory';
import { unavailablePaymentProvider } from '@/infrastructure/payments/providers/unavailable-payment.provider';
import { HttpAdminRepository } from '@/infrastructure/repositories/http/http-admin.repository';
import {
  HttpAuthRepository,
  HttpCustomerRepository,
  HttpPartnerRepository,
} from '@/infrastructure/repositories/http/http-account.repositories';
import {
  HttpCheckoutRepository,
  HttpCouponRepository,
  HttpOrderRepository,
  HttpWhatsAppOrderRepository,
} from '@/infrastructure/repositories/http/http-commerce.repositories';
import {
  HttpCatalogRepository,
  HttpHomeRepository,
  HttpProductRepository,
  HttpStockAlertRepository,
  HttpStoreRepository,
} from '@/infrastructure/repositories/http/http-storefront.repositories';
import { MockAdminRepository } from '@/infrastructure/repositories/mock/mock-admin.repository';
import { MockAuthRepository } from '@/infrastructure/repositories/mock/mock-auth.repository';
import { MockCatalogRepository } from '@/infrastructure/repositories/mock/mock-catalog.repository';
import { MockCheckoutRepository } from '@/infrastructure/repositories/mock/mock-checkout.repository';
import { MockCouponRepository } from '@/infrastructure/repositories/mock/mock-coupon.repository';
import { MockCustomerRepository } from '@/infrastructure/repositories/mock/mock-customer.repository';
import { MockDatabase } from '@/infrastructure/repositories/mock/mock-database';
import { MockHomeRepository } from '@/infrastructure/repositories/mock/mock-home.repository';
import { MockOrderRepository } from '@/infrastructure/repositories/mock/mock-order.repository';
import { MockPartnerRepository } from '@/infrastructure/repositories/mock/mock-partner.repository';
import { MockProductRepository } from '@/infrastructure/repositories/mock/mock-product.repository';
import {
  createMockRuntime,
  type MockRuntime,
} from '@/infrastructure/repositories/mock/mock-runtime';
import { MockStockAlertRepository } from '@/infrastructure/repositories/mock/mock-stock-alert.repository';
import { MockStoreRepository } from '@/infrastructure/repositories/mock/mock-store.repository';
import { MockWhatsAppOrderRepository } from '@/infrastructure/repositories/mock/mock-whatsapp-order.repository';
import {
  SupabaseAccountReader,
  SupabaseAuthRepository,
  SupabaseCustomerRepository,
} from '@/infrastructure/repositories/supabase/supabase-account.repositories';
import {
  SupabaseCatalogRepository,
  SupabaseProductRepository,
} from '@/infrastructure/repositories/supabase/supabase-catalog.repositories';
import { SupabaseCartQuoteRepository } from '@/infrastructure/repositories/supabase/supabase-cart-quote.repository';
import {
  SupabaseHomeRepository,
  SupabaseStoreRepository,
} from '@/infrastructure/repositories/supabase/supabase-content.repositories';
import {
  SupabaseAdminRepository,
  SupabaseWhatsAppOrderRepository,
} from '@/infrastructure/repositories/supabase/supabase-whatsapp-order.repositories';
import { createShippingProvider } from '@/infrastructure/shipping/shipping-provider.factory';
import {
  unavailableAddressLookup,
  unavailableShippingProvider,
} from '@/infrastructure/shipping/providers/unavailable-shipping.provider';
import {
  createAnonymousSupabaseClient,
  createSupabaseClient,
  type PuraForcaSupabaseClient,
} from '@/infrastructure/supabase/supabase-client';
import { synchronizeSupabaseSession } from '@/infrastructure/supabase/supabase-session-sync';
import { DemoTools } from '@/infrastructure/repositories/mock/demo-tools';

/** Public, read-only storefront services: everything an indexable page needs. */
export interface StorefrontServices {
  readonly home: HomeService;
  readonly store: StoreService;
  readonly catalog: CatalogService;
  readonly products: ProductService;
}

export interface Dependencies extends StorefrontServices {
  readonly cartQuotes: CartQuoteService | null;
  readonly isMockMode: boolean;
  /** Features the data source serves; screens hide the rest instead of failing. */
  readonly capabilities: BackendCapabilities;
  readonly coupons: CouponService;
  readonly stockAlerts: StockAlertService;
  readonly shipping: ShippingService;
  readonly payments: PaymentService;
  readonly checkout: CheckoutService;
  readonly whatsAppOrders: WhatsAppOrderService;
  readonly auth: AuthService;
  readonly customers: CustomerService;
  readonly orders: OrderService;
  readonly partners: PartnerService;
  readonly admin: AdminService;
  readonly cardTokenizer: CardTokenizer;
  /** Mock-only helpers (e.g. simulate a Pix confirmation); null in API mode. */
  readonly demoTools: DemoTools | null;
}

interface RepositorySet {
  readonly home: HomeRepository;
  readonly store: StoreRepository;
  readonly catalog: CatalogRepository;
  readonly products: ProductRepository;
  readonly coupons: CouponRepository;
  readonly stockAlerts: StockAlertRepository;
  readonly checkout: CheckoutRepository;
  readonly whatsAppOrders: WhatsAppOrderRepository;
  readonly auth: AuthRepository;
  readonly customers: CustomerRepository;
  readonly orders: OrderRepository;
  readonly partners: PartnerRepository;
  readonly admin: AdminRepository;
}

type StorefrontRepositories = Pick<RepositorySet, 'home' | 'store' | 'catalog' | 'products'>;

interface MockBackend {
  readonly database: MockDatabase;
  readonly runtime: MockRuntime;
}

function createMockStorefrontRepositories({
  database,
  runtime,
}: MockBackend): StorefrontRepositories {
  return {
    home: new MockHomeRepository(database, runtime),
    store: new MockStoreRepository(database, runtime),
    catalog: new MockCatalogRepository(database, runtime),
    products: new MockProductRepository(database, runtime),
  };
}

function createHttpStorefrontRepositories(http: HttpClient): StorefrontRepositories {
  return {
    home: new HttpHomeRepository(http),
    store: new HttpStoreRepository(http),
    catalog: new HttpCatalogRepository(http),
    products: new HttpProductRepository(http),
  };
}

function createSupabaseStorefrontRepositories(
  client: PuraForcaSupabaseClient,
): StorefrontRepositories {
  const products = new SupabaseProductRepository(client);
  return {
    home: new SupabaseHomeRepository(client, products),
    store: new SupabaseStoreRepository(client),
    catalog: new SupabaseCatalogRepository(client),
    products,
  };
}

function createStorefrontServicesFrom(
  repositories: StorefrontRepositories,
  capabilities: BackendCapabilities,
): StorefrontServices {
  return {
    home: createHomeService(repositories.home, capabilities),
    store: createStoreService(repositories.store, capabilities),
    catalog: createCatalogService(repositories.catalog),
    products: createProductService(repositories.products),
  };
}

/**
 * Storefront services for build-time prerendering. Nothing here may depend on a visitor:
 * no session, no persisted storage and no simulated latency.
 */
export function createStorefrontServices(env: AppEnvironment): StorefrontServices {
  const capabilities = resolveBackendCapabilities(env.dataSource);
  if (env.dataSource === 'mock') {
    return createStorefrontServicesFrom(
      createMockStorefrontRepositories({
        database: new MockDatabase(createMemoryStorage()),
        runtime: createMockRuntime(0),
      }),
      capabilities,
    );
  }
  if (env.dataSource === 'supabase') {
    return createStorefrontServicesFrom(
      createSupabaseStorefrontRepositories(createAnonymousSupabaseClient(env)),
      capabilities,
    );
  }
  const http = createHttpClient({
    baseUrl: env.apiUrl,
    timeoutInMs: env.apiTimeoutInMs,
    getAccessToken: async () => null,
  });
  return createStorefrontServicesFrom(createHttpStorefrontRepositories(http), capabilities);
}

/**
 * Composition root. Swapping mock for API mode happens here only; screens, hooks and
 * services stay identical.
 */
export function createDependencies(env: AppEnvironment, storage: KeyValueStorage): Dependencies {
  const http = env.dataSource === 'supabase'
    ? unavailableHttpClient
    : createHttpClient({
        baseUrl: env.apiUrl,
        timeoutInMs: env.apiTimeoutInMs,
        getAccessToken: async () => getAccessToken(),
      });
  const isMockMode = env.dataSource === 'mock';
  const capabilities = resolveBackendCapabilities(env.dataSource);
  const mock = isMockMode
    ? { database: new MockDatabase(storage), runtime: createMockRuntime(env.mockLatencyInMs) }
    : null;

  const paymentProvider = capabilities.onlineCheckout
    ? createPaymentProvider(env.paymentProvider, { http, mock })
    : unavailablePaymentProvider;
  const shippingProvider = capabilities.shippingQuotes
    ? createShippingProvider(env.shippingProvider, { http, mock })
    : unavailableShippingProvider;

  const httpRepositories = (): RepositorySet => ({
    ...createHttpStorefrontRepositories(http),
    coupons: new HttpCouponRepository(http),
    stockAlerts: new HttpStockAlertRepository(http),
    checkout: new HttpCheckoutRepository(http),
    whatsAppOrders: new HttpWhatsAppOrderRepository(http),
    auth: new HttpAuthRepository(http),
    customers: new HttpCustomerRepository(http),
    orders: new HttpOrderRepository(http),
    partners: new HttpPartnerRepository(http),
    admin: new HttpAdminRepository(http),
  });

  const supabaseClient = env.dataSource === 'supabase' ? createSupabaseClient(env) : null;

  /**
   * Supabase serves the domains already migrated (storefront, auth, account, WhatsApp orders,
   * customers and the dashboard). Remaining domains reject explicitly through the unavailable
   * REST client instead of falling through to mock data or a separate API.
   */
  const supabaseRepositories = (client: PuraForcaSupabaseClient): RepositorySet => {
    const accounts = new SupabaseAccountReader(client);
    const auth = new SupabaseAuthRepository(client, accounts, env.siteUrl);
    synchronizeSupabaseSession(client, auth, {
      whenHydrated: whenAuthStoreHydrated,
      getSession: () => useAuthStore.getState().session,
      setSession: (session) => useAuthStore.getState().setSession(session),
      clearSession: () => useAuthStore.getState().clearSession(),
    });
    return {
      ...httpRepositories(),
      ...createSupabaseStorefrontRepositories(client),
      auth,
      customers: new SupabaseCustomerRepository(client, accounts),
      whatsAppOrders: new SupabaseWhatsAppOrderRepository(client, accounts),
      admin: new SupabaseAdminRepository(http, client),
    };
  };

  const repositories: RepositorySet = mock
    ? {
        ...createMockStorefrontRepositories(mock),
        coupons: new MockCouponRepository(mock.database, mock.runtime, getCurrentUser),
        stockAlerts: new MockStockAlertRepository(mock.database, mock.runtime),
        checkout: new MockCheckoutRepository(
          mock.database,
          mock.runtime,
          getCurrentUser,
          paymentProvider,
          shippingProvider,
        ),
        whatsAppOrders: new MockWhatsAppOrderRepository(
          mock.database,
          mock.runtime,
          getCurrentUser,
        ),
        auth: new MockAuthRepository(mock.database, mock.runtime, getCurrentUser),
        customers: new MockCustomerRepository(mock.database, mock.runtime, getCurrentUser),
        orders: new MockOrderRepository(mock.database, mock.runtime, getCurrentUser),
        partners: new MockPartnerRepository(
          mock.database,
          mock.runtime,
          getCurrentUser,
          env.siteUrl,
        ),
        admin: new MockAdminRepository(mock.database, mock.runtime, getCurrentUser),
      }
    : supabaseClient
      ? supabaseRepositories(supabaseClient)
      : httpRepositories();

  const sessionSink = {
    setSession: useAuthStore.getState().setSession,
    clearSession: useAuthStore.getState().clearSession,
  };

  return {
    isMockMode,
    cartQuotes: supabaseClient
      ? createCartQuoteService(new SupabaseCartQuoteRepository(supabaseClient))
      : null,
    capabilities,
    ...createStorefrontServicesFrom(repositories, capabilities),
    coupons: createCouponService(repositories.coupons),
    stockAlerts: createStockAlertService(repositories.stockAlerts),
    shipping: createShippingService(
      shippingProvider,
      !capabilities.addressLookup
        ? unavailableAddressLookup
        : mock
          ? new MockAddressLookupAdapter(mock.database, mock.runtime)
          : new HttpAddressLookupAdapter(http),
    ),
    payments: createPaymentService(paymentProvider),
    checkout: createCheckoutService(repositories.checkout),
    whatsAppOrders: createWhatsAppOrderService(repositories.whatsAppOrders),
    auth: createAuthService(repositories.auth, sessionSink),
    customers: createCustomerService(repositories.customers),
    orders: createOrderService(repositories.orders, repositories.products),
    partners: createPartnerService(repositories.partners),
    admin: createAdminService(repositories.admin),
    cardTokenizer: isMockMode ? mockCardTokenizer : unavailableCardTokenizer,
    demoTools: mock ? new DemoTools(mock.database, getCurrentUser) : null,
  };
}
