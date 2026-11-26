import type { HttpClient } from '@/core/api/http-client';

import { BackendShippingProvider } from './backend-shipping.provider';

/** Frenet quotes are produced by the backend; its token must never reach the client. */
export function createFrenetProvider(http: HttpClient): BackendShippingProvider {
  return new BackendShippingProvider(http, 'frenet');
}
