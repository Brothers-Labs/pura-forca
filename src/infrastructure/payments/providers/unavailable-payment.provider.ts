import { AppError } from '@/core/errors/app-error';
import type { PaymentProvider } from '@/features/payments/repositories/payment-provider';

async function rejectPayment(): Promise<never> {
  throw new AppError('NOT_IMPLEMENTED', 'Pagamento online indisponível neste momento.');
}

/** Keeps a storefront without online checkout independent of gateway configuration. */
export const unavailablePaymentProvider: PaymentProvider = {
  name: 'unavailable',
  getAvailableMethods: rejectPayment,
  createPayment: rejectPayment,
  getPaymentStatus: rejectPayment,
};
