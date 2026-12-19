import { buildCartItem } from '../../../../tests/factories/domain.factories';

import type { CartQuote } from '../models/cart-quote.schema';
import { createCartQuoteService } from './cart-quote.service';

const quote: CartQuote = {
  items: [{ ...buildCartItem({ unitPriceInCents: 15900, quantity: 2 }), lineTotalInCents: 31800 }],
  totals: {
    itemsCount: 2,
    subtotalInCents: 31800,
    discountInCents: 3180,
    shippingInCents: 0,
    paymentDiscountInCents: 0,
    totalInCents: 28620,
  },
  couponValidation: {
    valid: true,
    discountInCents: 3180,
    freeShipping: false,
    eligibleSubtotalInCents: 31800,
  },
};

describe('authoritative cart quote', () => {
  it('sends only IDs, quantity and coupon and preserves server snapshots and totals', async () => {
    const request = {
      items: [{ productId: 'product-1', variantId: null, quantity: 2, unitPriceInCents: 1 }],
      couponCode: 'AMIGOS',
      subtotalInCents: 2,
    };
    const repository = { quote: jest.fn().mockResolvedValue(quote) };
    const service = createCartQuoteService(repository);
    await expect(service.quote(request)).resolves.toEqual(quote);
    expect(repository.quote).toHaveBeenCalledWith({
      items: [{ productId: 'product-1', variantId: null, quantity: 2 }],
      couponCode: 'AMIGOS',
    });
  });

  it('rejects an empty selection without calling the backend', async () => {
    const repository = { quote: jest.fn() };
    await expect(
      createCartQuoteService(repository).quote({ items: [], couponCode: null }),
    ).rejects.toMatchObject({ code: 'VALIDATION_FAILED' });
    expect(repository.quote).not.toHaveBeenCalled();
  });

  it('does not invent totals or fall back to cart prices when the server fails', async () => {
    const failure = new Error('backend unavailable');
    const repository = { quote: jest.fn().mockRejectedValue(failure) };
    await expect(
      createCartQuoteService(repository).quote({
        items: [{ productId: 'product-1', variantId: null, quantity: 2 }],
        couponCode: null,
      }),
    ).rejects.toBe(failure);
  });

  it('rejects malformed server financial data', async () => {
    const repository = {
      quote: jest
        .fn()
        .mockResolvedValue({ ...quote, totals: { ...quote.totals, totalInCents: -1 } }),
    };
    await expect(
      createCartQuoteService(repository).quote({
        items: [{ productId: 'product-1', variantId: null, quantity: 2 }],
        couponCode: null,
      }),
    ).rejects.toMatchObject({ code: 'VALIDATION_FAILED' });
  });
});
