import type { HttpClient } from '@/core/api/http-client';
import type { PaymentProviderName } from '@/core/config/env';
import type { PaymentProvider } from '@/features/payments/repositories/payment-provider';
import type { MockDatabase } from '@/infrastructure/repositories/mock/mock-database';
import type { MockRuntime } from '@/infrastructure/repositories/mock/mock-runtime';

import { createAsaasPaymentProvider } from './providers/asaas-payment.provider';
import { createMercadoPagoPaymentProvider } from './providers/mercado-pago-payment.provider';
import { MockPaymentProvider } from './providers/mock-payment.provider';
import { createPagarmePaymentProvider } from './providers/pagarme-payment.provider';

interface PaymentProviderDependencies {
  readonly http: HttpClient;
  readonly mock: { readonly database: MockDatabase; readonly runtime: MockRuntime } | null;
}

export function createPaymentProvider(
  name: PaymentProviderName,
  { http, mock }: PaymentProviderDependencies,
): PaymentProvider {
  switch (name) {
    case 'mock':
      if (!mock)
        throw new Error('The mock payment provider requires EXPO_PUBLIC_DATA_SOURCE=mock.');
      return new MockPaymentProvider(mock.database, mock.runtime);
    case 'asaas':
      return createAsaasPaymentProvider(http);
    case 'mercado-pago':
      return createMercadoPagoPaymentProvider(http);
    case 'pagarme':
      return createPagarmePaymentProvider(http);
  }
}
