import type { PaymentMethod, PaymentStatusResult } from '../models/payment.schema';
import type { PaymentProvider } from '../repositories/payment-provider';

export interface PaymentService {
  readonly providerName: string;
  listMethods(): Promise<readonly PaymentMethod[]>;
  getStatus(paymentId: string): Promise<PaymentStatusResult>;
}

/** Payment creation happens inside checkout confirmation; the UI only lists and polls. */
export function createPaymentService(provider: PaymentProvider): PaymentService {
  return {
    providerName: provider.name,
    listMethods: () => provider.getAvailableMethods(),
    getStatus: (paymentId) => provider.getPaymentStatus(paymentId),
  };
}
