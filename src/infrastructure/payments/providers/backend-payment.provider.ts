import { z } from 'zod';

import { dataResponseSchema } from '@/core/api/api-contracts';
import type { HttpClient } from '@/core/api/http-client';
import {
  createPaymentRequestSchema,
  paymentMethodSchema,
  paymentSchema,
  paymentStatusSchema,
  type CreatePaymentRequest,
} from '@/features/payments/models/payment.schema';
import type { PaymentProvider } from '@/features/payments/repositories/payment-provider';

const paymentStatusResponseSchema = dataResponseSchema(
  z.object({ paymentId: z.string(), status: paymentStatusSchema, updatedAt: z.string() }),
);

/**
 * Every gateway is reached through the Pura Força backend, which holds the credentials,
 * creates charges, processes webhooks and enforces idempotency. The client only sends
 * the provider name as a routing hint and gateway tokens produced by hosted fields.
 */
export class BackendPaymentProvider implements PaymentProvider {
  constructor(
    private readonly http: HttpClient,
    readonly name: string,
  ) {}

  async getAvailableMethods() {
    const response = await this.http.request('/payment-methods', {
      query: { provider: this.name },
      schema: dataResponseSchema(z.array(paymentMethodSchema)),
    });
    return response.data;
  }

  async createPayment(request: CreatePaymentRequest) {
    const body = createPaymentRequestSchema.parse(request);
    const response = await this.http.request('/payments', {
      method: 'POST',
      body: { ...body, provider: this.name },
      idempotencyKey: body.idempotencyKey,
      schema: dataResponseSchema(paymentSchema),
    });
    return response.data;
  }

  async getPaymentStatus(paymentId: string) {
    const response = await this.http.request(`/payments/${encodeURIComponent(paymentId)}`, {
      schema: paymentStatusResponseSchema,
    });
    return response.data;
  }
}
