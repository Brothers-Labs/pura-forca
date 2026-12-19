import type { CartQuoteRepository } from '@/features/cart/repositories/cart-quote.repository';
import { cartQuoteSchema, type CartQuoteRequest } from '@/features/cart/models/cart-quote.schema';
import type { PuraForcaSupabaseClient } from '@/infrastructure/supabase/supabase-client';
import { unwrap } from '@/infrastructure/supabase/supabase-errors';
import { parseOrThrow } from '@/shared/utils/validation';

export class SupabaseCartQuoteRepository implements CartQuoteRepository {
  constructor(private readonly client: PuraForcaSupabaseClient) {}

  async quote(request: CartQuoteRequest) {
    const data = unwrap(
      await this.client.rpc('quote_whatsapp_cart', {
        p_items: request.items.map(({ productId, variantId, quantity }) => ({
          productId,
          variantId,
          quantity,
        })),
        p_coupon_code: request.couponCode,
      }),
    );
    return parseOrThrow(cartQuoteSchema, data);
  }
}
