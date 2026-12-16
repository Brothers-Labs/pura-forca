import { z } from 'zod';

import { dataResponseSchema } from '@/core/api/api-contracts';
import type { HttpClient } from '@/core/api/http-client';
import {
  checkoutRequestSchema,
  type CheckoutRequest,
} from '@/features/checkout/models/checkout.schema';
import {
  whatsAppOrderRequestSchema,
  whatsAppOrderSchema,
  type WhatsAppOrderRequest,
} from '@/features/checkout/models/whatsapp-order.schema';
import type { CheckoutRepository } from '@/features/checkout/repositories/checkout.repository';
import type { WhatsAppOrderRepository } from '@/features/checkout/repositories/whatsapp-order.repository';
import { couponSchema, couponRejectionReasonSchema } from '@/features/coupons/models/coupon.schema';
import type {
  CouponRepository,
  CouponValidationRequest,
} from '@/features/coupons/repositories/coupon.repository';
import { orderSchema } from '@/features/orders/models/order.schema';
import type { OrderRepository } from '@/features/orders/repositories/order.repository';

const couponValidationSchema = z.discriminatedUnion('valid', [
  z.object({
    valid: z.literal(true),
    coupon: couponSchema,
    discountInCents: z.number().int(),
    freeShipping: z.boolean(),
    eligibleSubtotalInCents: z.number().int(),
  }),
  z.object({ valid: z.literal(false), reason: couponRejectionReasonSchema, message: z.string() }),
]);

export class HttpCouponRepository implements CouponRepository {
  constructor(private readonly http: HttpClient) {}

  async validate(request: CouponValidationRequest) {
    // The server re-prices the items it receives; client totals are informational only.
    const response = await this.http.request('/cart/coupon', {
      method: 'POST',
      body: {
        code: request.code,
        items: request.items.map(({ productId, totalInCents }) => ({ productId, totalInCents })),
        channel: request.channel,
      },
      schema: dataResponseSchema(couponValidationSchema),
    });
    return response.data;
  }
}

export class HttpCheckoutRepository implements CheckoutRepository {
  constructor(private readonly http: HttpClient) {}

  async confirm(request: CheckoutRequest) {
    const body = checkoutRequestSchema.parse(request);
    const response = await this.http.request('/checkout/confirm', {
      method: 'POST',
      body,
      idempotencyKey: body.idempotencyKey,
      schema: dataResponseSchema(orderSchema),
    });
    return response.data;
  }
}

export class HttpWhatsAppOrderRepository implements WhatsAppOrderRepository {
  constructor(private readonly http: HttpClient) {}

  async create(request: WhatsAppOrderRequest) {
    const body = whatsAppOrderRequestSchema.parse(request);
    const response = await this.http.request('/whatsapp-orders', {
      method: 'POST',
      body,
      idempotencyKey: body.idempotencyKey,
      schema: dataResponseSchema(whatsAppOrderSchema),
    });
    return response.data;
  }

  async listMine() {
    const response = await this.http.request('/customers/me/whatsapp-orders', {
      schema: dataResponseSchema(z.array(whatsAppOrderSchema)),
    });
    return response.data;
  }
}

export class HttpOrderRepository implements OrderRepository {
  constructor(private readonly http: HttpClient) {}

  async listMine() {
    const response = await this.http.request('/customers/me/orders', {
      schema: dataResponseSchema(z.array(orderSchema)),
    });
    return response.data;
  }

  async getById(orderId: string) {
    const response = await this.http.request(`/orders/${encodeURIComponent(orderId)}`, {
      schema: dataResponseSchema(orderSchema),
    });
    return response.data;
  }

  async findForTracking(orderNumber: string, email: string) {
    const response = await this.http.request('/orders/tracking', {
      method: 'POST',
      body: { orderNumber, email },
      schema: dataResponseSchema(orderSchema),
    });
    return response.data;
  }
}
