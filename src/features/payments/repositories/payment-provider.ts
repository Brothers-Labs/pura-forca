import type {
  CreatePaymentRequest,
  PaymentMethod,
  PaymentResult,
  PaymentStatusResult,
} from '../models/payment.schema';

/**
 * Gateway-agnostic payment contract. Implementations talk to the Pura Força backend,
 * never to a gateway's private API from the client.
 */
export interface PaymentProvider {
  readonly name: string;
  getAvailableMethods(): Promise<readonly PaymentMethod[]>;
  createPayment(request: CreatePaymentRequest): Promise<PaymentResult>;
  getPaymentStatus(paymentId: string): Promise<PaymentStatusResult>;
}
