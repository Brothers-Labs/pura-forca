import { env, type AppEnvironment } from '@/core/config/env';
import { createDependencies } from '@/core/providers/dependencies';
import { createMemoryStorage } from '@/core/storage/memory-storage';
import {
  createSupabaseClient,
  type PuraForcaSupabaseClient,
} from '@/infrastructure/supabase/supabase-client';

const mockRequest = jest.fn();

jest.mock('@/core/api/http-client', () => ({
  createHttpClient: () => ({ request: mockRequest }),
}));
jest.mock('@/infrastructure/supabase/supabase-client', () => ({
  createSupabaseClient: jest.fn(),
}));
jest.mock('@/infrastructure/supabase/supabase-session-sync', () => ({
  synchronizeSupabaseSession: jest.fn(),
}));

const production: AppEnvironment = {
  ...env,
  appEnv: 'production',
  dataSource: 'supabase',
  supabaseUrl: 'https://example.supabase.co',
  supabasePublishableKey: 'sb_publishable_example',
  paymentProvider: 'mock',
  shippingProvider: 'mock',
};

describe('Supabase dependency composition', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.mocked(createSupabaseClient).mockReturnValue({} as PuraForcaSupabaseClient);
  });

  it.each([
    ['mock', 'mock'],
    ['asaas', 'melhor-envio'],
  ] as const)(
    'starts production with inactive %s/%s integrations',
    (paymentProvider, shippingProvider) => {
      const dependencies = createDependencies(
        { ...production, paymentProvider, shippingProvider },
        createMemoryStorage(),
      );

      expect(dependencies.isMockMode).toBe(false);
      expect(dependencies.demoTools).toBeNull();
      expect(dependencies.capabilities.onlineCheckout).toBe(false);
      expect(dependencies.capabilities.shippingQuotes).toBe(false);
      expect(mockRequest).not.toHaveBeenCalled();
    },
  );

  it('rejects disabled operations explicitly without calling the REST backend', async () => {
    const dependencies = createDependencies(production, createMemoryStorage());
    const item = { productId: 'product-1', variantId: null, quantity: 1 };

    for (const operation of [
      dependencies.payments.listMethods(),
      dependencies.payments.getStatus('payment-1'),
      dependencies.shipping.quote('01001000', [item]),
      dependencies.shipping.track('order-1'),
      dependencies.shipping.lookupAddress('01001000'),
    ]) {
      await expect(operation).rejects.toMatchObject({ code: 'NOT_IMPLEMENTED' });
    }
    expect(mockRequest).not.toHaveBeenCalled();
  });

  it('keeps catalog reads on Supabase instead of using demonstration data', async () => {
    const order = jest.fn().mockResolvedValue({ data: [], error: null });
    const from = jest.fn(() => ({ select: () => ({ eq: () => ({ order }) }) }));
    jest
      .mocked(createSupabaseClient)
      .mockReturnValue({ from } as unknown as PuraForcaSupabaseClient);
    const dependencies = createDependencies(production, createMemoryStorage());

    await expect(dependencies.catalog.getCategoryTree()).resolves.toEqual({
      all: [],
      roots: [],
      menu: [],
    });
    expect(from).toHaveBeenCalledWith('categories');
    expect(mockRequest).not.toHaveBeenCalled();
  });

  it('rejects an unmigrated repository without calling localhost or a separate REST API', async () => {
    const dependencies = createDependencies(production, createMemoryStorage());

    await expect(dependencies.orders.listMine()).rejects.toMatchObject({ code: 'NOT_IMPLEMENTED' });
    expect(mockRequest).not.toHaveBeenCalled();
  });
});
