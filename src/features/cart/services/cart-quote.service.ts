import { parseOrThrow } from '@/shared/utils/validation';

import {
  cartQuoteRequestSchema,
  cartQuoteSchema,
  type CartQuote,
  type CartQuoteRequestInput,
} from '../models/cart-quote.schema';
import type { CartQuoteRepository } from '../repositories/cart-quote.repository';

export interface CartQuoteService {
  quote(input: CartQuoteRequestInput): Promise<CartQuote>;
}

/** The browser sends selections only; all display snapshots and commercial totals come back. */
export function createCartQuoteService(repository: CartQuoteRepository): CartQuoteService {
  return {
    quote: async (input) => {
      const request = parseOrThrow(cartQuoteRequestSchema, input);
      return parseOrThrow(cartQuoteSchema, await repository.quote(request));
    },
  };
}
