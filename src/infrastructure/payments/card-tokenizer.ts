import { AppError } from '@/core/errors/app-error';
import type { CardPaymentData } from '@/features/payments/models/payment.schema';
import { onlyDigits } from '@/shared/utils/document';
import { generateId } from '@/shared/utils/id';

export interface RawCardInput {
  readonly holderName: string;
  readonly number: string;
  readonly expiry: string;
  readonly securityCode: string;
}

/**
 * Converts raw card input into a gateway token. The raw values must be discarded right
 * after this call; only the token, holder name and last four digits leave the form.
 */
export interface CardTokenizer {
  tokenize(card: RawCardInput): Promise<CardPaymentData>;
}

function detectBrand(cardNumber: string): string {
  if (/^4/.test(cardNumber)) return 'Visa';
  if (/^(5[1-5]|2[2-7])/.test(cardNumber)) return 'Mastercard';
  if (/^3[47]/.test(cardNumber)) return 'American Express';
  if (
    /^(4011|4312|4389|4514|4576|5041|5066|5067|509|6277|6362|6363|650|6516|6550)/.test(cardNumber)
  ) {
    return 'Elo';
  }
  return 'Cartão';
}

export function isValidLuhn(cardNumber: string): boolean {
  const digits = onlyDigits(cardNumber);
  if (digits.length < 13 || digits.length > 19) return false;
  let sum = 0;
  for (let index = 0; index < digits.length; index += 1) {
    let digit = Number(digits[digits.length - 1 - index]);
    if (index % 2 === 1) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
  }
  return sum % 10 === 0;
}

/** Demo tokenizer: produces an opaque token locally. Never used with real card data. */
export const mockCardTokenizer: CardTokenizer = {
  async tokenize(card) {
    const digits = onlyDigits(card.number);
    if (!isValidLuhn(digits)) {
      throw new AppError('VALIDATION_FAILED', 'Número de cartão inválido.');
    }
    return {
      token: generateId('tok_demo'),
      holderName: card.holderName.trim(),
      lastFourDigits: digits.slice(-4),
      brand: detectBrand(digits),
    };
  },
};

/**
 * Production tokenization must use the gateway's hosted fields or JS SDK so card data
 * never touches Pura Força servers (PCI DSS SAQ A).
 */
export const unavailableCardTokenizer: CardTokenizer = {
  async tokenize() {
    throw new AppError(
      'NOT_IMPLEMENTED',
      'Pagamento com cartão indisponível até a integração com o gateway ser concluída.',
    );
  },
};
