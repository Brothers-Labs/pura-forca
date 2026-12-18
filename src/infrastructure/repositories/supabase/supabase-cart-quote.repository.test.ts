import { buildCartItem } from '../../../../tests/factories/domain.factories';

import type { PuraForcaSupabaseClient } from '@/infrastructure/supabase/supabase-client';

import { SupabaseCartQuoteRepository } from './supabase-cart-quote.repository';

describe('Supabase cart quote repository', () => {
  it('calls the read-only RPC with selections only and parses authoritative response data', async () => {
    const quote = {
      items: [buildCartItem({ unitPriceInCents: 9900, lineTotalInCents: 9900 })],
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
    const rpc = jest.fn().mockResolvedValue({ data: quote, error: null });
    const repository = new SupabaseCartQuoteRepository({
      rpc,
    } as unknown as PuraForcaSupabaseClient);
    await expect(
      repository.quote({
        items: [{ productId: 'prd_test', variantId: null, quantity: 1 }],
        couponCode: null,
      }),
    ).resolves.toEqual(quote);
    expect(rpc).toHaveBeenCalledWith('quote_whatsapp_cart', {
      p_items: [{ productId: 'prd_test', variantId: null, quantity: 1 }],
      p_coupon_code: null,
    });
  });

  it('propagates Supabase stock errors rather than returning cached financial data', async () => {
    const rpc = jest
      .fn()
      .mockResolvedValue({
        data: null,
        error: { code: 'P0001', message: 'INSUFFICIENT_STOCK', details: 'Estoque insuficiente.' },
      });
    const repository = new SupabaseCartQuoteRepository({
      rpc,
    } as unknown as PuraForcaSupabaseClient);
    await expect(
      repository.quote({
        items: [{ productId: 'prd_test', variantId: null, quantity: 1 }],
        couponCode: null,
      }),
    ).rejects.toMatchObject({ code: 'INSUFFICIENT_STOCK' });
  });
});
