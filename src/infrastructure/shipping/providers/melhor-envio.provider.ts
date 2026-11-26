import type { HttpClient } from '@/core/api/http-client';

import { BackendShippingProvider } from './backend-shipping.provider';

/** Melhor Envio quotes are produced by the backend; its token must never reach the client. */
export function createMelhorEnvioProvider(http: HttpClient): BackendShippingProvider {
  return new BackendShippingProvider(http, 'melhor-envio');
}
