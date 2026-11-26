import type { HttpClient } from '@/core/api/http-client';

import { BackendPaymentProvider } from './backend-payment.provider';

/**
 * Asaas integration entry point. The Asaas API key lives only on the backend; this
 * adapter never calls api.asaas.com directly. See docs/PAYMENT_INTEGRATION.md.
 */
export function createAsaasPaymentProvider(http: HttpClient): BackendPaymentProvider {
  return new BackendPaymentProvider(http, 'asaas');
}
