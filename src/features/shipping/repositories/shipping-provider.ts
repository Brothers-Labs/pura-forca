import type {
  AddressLookup,
  ShipmentTracking,
  ShippingQuote,
  ShippingQuoteRequest,
} from '../models/shipping.schema';

/**
 * Carrier-agnostic contract. Real providers (Melhor Envio, Frenet, Correios) are called by
 * the backend, which recalculates weights and dimensions from its own catalog.
 */
export interface ShippingProvider {
  readonly name: string;
  quote(request: ShippingQuoteRequest): Promise<ShippingQuote>;
  track(orderId: string): Promise<ShipmentTracking>;
}

export interface AddressLookupAdapter {
  /** Returns null when the postal code is unknown so the customer can type the address. */
  lookup(postalCode: string): Promise<AddressLookup | null>;
}
