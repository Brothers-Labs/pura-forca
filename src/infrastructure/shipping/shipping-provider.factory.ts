import type { HttpClient } from '@/core/api/http-client';
import type { ShippingProviderName } from '@/core/config/env';
import type { ShippingProvider } from '@/features/shipping/repositories/shipping-provider';
import type { MockDatabase } from '@/infrastructure/repositories/mock/mock-database';
import type { MockRuntime } from '@/infrastructure/repositories/mock/mock-runtime';

import { createFrenetProvider } from './providers/frenet.provider';
import { createMelhorEnvioProvider } from './providers/melhor-envio.provider';
import { MockShippingProvider } from './providers/mock-shipping.provider';

interface ShippingProviderDependencies {
  readonly http: HttpClient;
  readonly mock: { readonly database: MockDatabase; readonly runtime: MockRuntime } | null;
}

export function createShippingProvider(
  name: ShippingProviderName,
  { http, mock }: ShippingProviderDependencies,
): ShippingProvider {
  switch (name) {
    case 'mock':
      if (!mock)
        throw new Error('The mock shipping provider requires EXPO_PUBLIC_DATA_SOURCE=mock.');
      return new MockShippingProvider(mock.database, mock.runtime);
    case 'melhor-envio':
      return createMelhorEnvioProvider(http);
    case 'frenet':
      return createFrenetProvider(http);
  }
}
