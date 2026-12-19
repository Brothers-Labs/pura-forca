import { renderHook } from '@testing-library/react-native';
import { useQuery } from '@tanstack/react-query';

import { buildCartItem } from '../../../../tests/factories/domain.factories';

import { useDependencies } from '@/core/providers/dependencies-context';

import { useCartStore } from '../store/cart.store';
import { useCartSummary } from './use-cart';

jest.mock('@tanstack/react-query', () => ({ useQuery: jest.fn() }));
jest.mock('@/core/providers/dependencies-context', () => ({ useDependencies: jest.fn() }));
jest.mock('@/shared/components/toast', () => ({
  toast: { info: jest.fn(), success: jest.fn(), error: jest.fn() },
}));
jest.mock('@/features/auth/store/auth.store', () => ({
  useAuthStore: (selector: (state: { session: null }) => unknown) => selector({ session: null }),
}));

const cachedShipping = {
  postalCode: '01310100',
  option: {
    id: 'cached-mock-shipping',
    provider: 'mock',
    carrier: 'Transportadora',
    serviceName: 'Antigo',
    serviceType: 'standard' as const,
    priceInCents: 1500,
    originalPriceInCents: 1500,
    isFreeShipping: false,
    estimatedBusinessDays: 5,
  },
};
const serverQuote = {
  items: [{ ...buildCartItem({ unitPriceInCents: 9900 }), lineTotalInCents: 9900 }],
  totals: {
    itemsCount: 1,
    subtotalInCents: 9900,
    discountInCents: 0,
    shippingInCents: 0,
    paymentDiscountInCents: 0,
    totalInCents: 9900,
  },
  couponValidation: null,
};

function configureQuote(error: Error | null = null, enabled = true) {
  jest.mocked(useDependencies).mockReturnValue({
    coupons: { validate: jest.fn() },
    capabilities: { coupons: false },
    cartQuotes: enabled ? { quote: jest.fn() } : null,
  } as never);
  jest.mocked(useQuery).mockReturnValue({
    data: serverQuote,
    error,
    isFetching: false,
    isPending: false,
    refetch: jest.fn(),
  } as never);
}

describe('cart summary source boundary', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useCartStore.setState({
      items: [buildCartItem({ unitPriceInCents: 1 })],
      couponCode: null,
      shipping: cachedShipping,
      ownerCustomerId: null,
    });
  });

  it('ignores persisted mock shipping and prices when a Supabase quote is available', async () => {
    configureQuote();
    const { result } = await renderHook(() => useCartSummary());
    expect(result.current.shipping).toBeNull();
    expect(result.current.items[0]?.unitPriceInCents).toBe(9900);
    expect(result.current.totals).toEqual(serverQuote.totals);
    expect(result.current.totals.shippingInCents).toBe(0);
  });

  it('does not expose old shipping or cached quote amounts after the backend rejects a refresh', async () => {
    configureQuote(new Error('Supabase unavailable'));
    const { result } = await renderHook(() => useCartSummary());
    expect(result.current.shipping).toBeNull();
    expect(result.current.items).toEqual([]);
    expect(result.current.totals.totalInCents).toBe(0);
    expect(result.current.quoteError).toBeInstanceOf(Error);
  });

  it('keeps selected demo shipping when no Supabase quote service is configured', async () => {
    configureQuote(null, false);
    const { result } = await renderHook(() => useCartSummary());
    expect(result.current.shipping).toEqual(cachedShipping);
    expect(result.current.items[0]?.unitPriceInCents).toBe(1);
    expect(result.current.totals.shippingInCents).toBe(1500);
  });
});
