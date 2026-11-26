import type { HttpClient } from '@/core/api/http-client';

import { BackendPaymentProvider } from './backend-payment.provider';

/** Contract-only stub: requires the backend Mercado Pago integration to exist. */
export function createMercadoPagoPaymentProvider(http: HttpClient): BackendPaymentProvider {
  return new BackendPaymentProvider(http, 'mercado-pago');
}
