import type { HttpClient } from '@/core/api/http-client';

import { BackendPaymentProvider } from './backend-payment.provider';

/** Contract-only stub: requires the backend Pagar.me integration to exist. */
export function createPagarmePaymentProvider(http: HttpClient): BackendPaymentProvider {
  return new BackendPaymentProvider(http, 'pagarme');
}
