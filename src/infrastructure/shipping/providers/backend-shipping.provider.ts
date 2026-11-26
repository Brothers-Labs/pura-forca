import type { HttpClient } from '@/core/api/http-client';
import { dataResponseSchema } from '@/core/api/api-contracts';
import {
  shipmentTrackingSchema,
  shippingQuoteRequestSchema,
  shippingQuoteSchema,
  type ShippingQuoteRequest,
} from '@/features/shipping/models/shipping.schema';
import type { ShippingProvider } from '@/features/shipping/repositories/shipping-provider';

/**
 * Talks to the Pura Força backend, which owns carrier credentials and recalculates the
 * package from its catalog. The provider name is a routing hint for the backend.
 */
export class BackendShippingProvider implements ShippingProvider {
  constructor(
    private readonly http: HttpClient,
    readonly name: string,
  ) {}

  async quote(request: ShippingQuoteRequest) {
    const body = shippingQuoteRequestSchema.parse(request);
    const response = await this.http.request('/shipping/quote', {
      method: 'POST',
      body: { ...body, provider: this.name },
      schema: dataResponseSchema(shippingQuoteSchema),
    });
    return response.data;
  }

  async track(orderId: string) {
    const response = await this.http.request(`/shipping/tracking/${encodeURIComponent(orderId)}`, {
      schema: dataResponseSchema(shipmentTrackingSchema),
    });
    return response.data;
  }
}
