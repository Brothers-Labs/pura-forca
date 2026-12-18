import type { CartQuote, CartQuoteRequest } from '../models/cart-quote.schema';

export interface CartQuoteRepository {
  quote(request: CartQuoteRequest): Promise<CartQuote>;
}
