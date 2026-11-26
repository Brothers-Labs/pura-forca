import { AppError } from '@/core/errors/app-error';
import {
  createPaymentRequestSchema,
  type CreatePaymentRequest,
  type Payment,
  type PaymentInstructions,
  type PaymentStatus,
} from '@/features/payments/models/payment.schema';
import type { PaymentProvider } from '@/features/payments/repositories/payment-provider';
import type { MockDatabase } from '@/infrastructure/repositories/mock/mock-database';
import { mockScenarios, type MockRuntime } from '@/infrastructure/repositories/mock/mock-runtime';
import { addDays, nowIso } from '@/shared/utils/date';
import { generateId } from '@/shared/utils/id';

const PIX_EXPIRATION_IN_DAYS = 1;
const BOLETO_DUE_IN_DAYS = 3;

/** Deliberately non-functional payloads that cannot be mistaken for real charges. */
function buildDemoInstructions(
  method: CreatePaymentRequest['method'],
  createdAt: string,
): PaymentInstructions | null {
  if (method === 'pix') {
    return {
      type: 'pix',
      copyPasteCode: 'DEMONSTRACAO-PURA-FORCA-SEM-VALOR-NAO-PAGUE',
      expiresAt: addDays(createdAt, PIX_EXPIRATION_IN_DAYS),
      isDemonstration: true,
    };
  }
  if (method === 'boleto') {
    return {
      type: 'boleto',
      digitableLine: 'DEMONSTRAÇÃO - BOLETO SEM VALOR - NÃO PAGUE',
      dueDate: addDays(createdAt, BOLETO_DUE_IN_DAYS),
      isDemonstration: true,
    };
  }
  return null;
}

function resolveCardStatus(holderName: string): PaymentStatus {
  const normalizedName = holderName.trim().toUpperCase();
  if (normalizedName === mockScenarios.failedCardHolderName) {
    throw new AppError('PAYMENT_FAILED', undefined, { details: { simulated: true } });
  }
  if (normalizedName === mockScenarios.declinedCardHolderName) return 'declined';
  if (normalizedName === mockScenarios.pendingCardHolderName) return 'pending';
  if (normalizedName === mockScenarios.cancelledCardHolderName) return 'cancelled';
  return 'approved';
}

const declineReasons: Partial<Record<PaymentStatus, string>> = {
  declined: 'Pagamento recusado pelo emissor do cartão (simulação).',
  cancelled: 'Pagamento cancelado (simulação).',
};

export class MockPaymentProvider implements PaymentProvider {
  readonly name = 'mock';

  constructor(
    private readonly database: MockDatabase,
    private readonly runtime: MockRuntime,
  ) {}

  async getAvailableMethods() {
    await this.runtime.delay();
    const methods = await this.database.read('paymentMethods');
    return methods.filter((method) => method.enabled).sort((a, b) => a.position - b.position);
  }

  async createPayment(request: CreatePaymentRequest): Promise<Payment> {
    await this.runtime.delay();
    const validRequest = createPaymentRequestSchema.parse(request);
    const createdAt = nowIso();
    const isCard = validRequest.method === 'credit_card' || validRequest.method === 'debit_card';
    if (isCard && !validRequest.card) {
      throw new AppError('VALIDATION_FAILED', 'Dados do cartão não informados.');
    }
    const status =
      isCard && validRequest.card ? resolveCardStatus(validRequest.card.holderName) : 'pending';

    return {
      id: generateId('payment'),
      orderId: validRequest.orderId,
      provider: this.name,
      method: validRequest.method,
      status,
      amountInCents: validRequest.amountInCents,
      installments: validRequest.installments,
      instructions: isCard
        ? { type: 'card', message: 'Transação simulada. Nenhuma cobrança foi realizada.' }
        : buildDemoInstructions(validRequest.method, createdAt),
      failureReason: declineReasons[status] ?? null,
      createdAt,
      updatedAt: createdAt,
    };
  }

  async getPaymentStatus(paymentId: string) {
    await this.runtime.delay();
    const orders = await this.database.read('orders');
    const payment = orders.find((order) => order.payment.id === paymentId)?.payment;
    if (!payment) throw new AppError('NOT_FOUND', 'Pagamento não encontrado.');
    return { paymentId, status: payment.status, updatedAt: payment.updatedAt };
  }
}
