const brlFormatter = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function assertIntegerCents(valueInCents: number): void {
  if (!Number.isSafeInteger(valueInCents)) {
    throw new RangeError(`Monetary values must be integer cents. Received: ${valueInCents}`);
  }
}

/** Formats integer cents as Brazilian Real, normalizing the non-breaking space Intl emits. */
export function formatCurrency(valueInCents: number): string {
  assertIntegerCents(valueInCents);
  return brlFormatter.format(valueInCents / 100).replace(/ /g, ' ');
}

/** Percentage discount in integer cents, rounded half-up to the nearest cent. */
export function calculatePercentageOf(valueInCents: number, percentage: number): number {
  assertIntegerCents(valueInCents);
  if (percentage < 0 || percentage > 100) {
    throw new RangeError(`Percentage must be between 0 and 100. Received: ${percentage}`);
  }
  return Math.round((valueInCents * percentage) / 100);
}

export function sumCents(values: readonly number[]): number {
  return values.reduce((total, value) => {
    assertIntegerCents(value);
    return total + value;
  }, 0);
}

export interface InstallmentPlan {
  readonly installments: number;
  readonly installmentValueInCents: number;
}

/**
 * Largest interest-free plan respecting the minimum installment value.
 * Installment value is rounded up so the displayed amount never undercharges.
 */
export function calculateInstallmentPlan(
  totalInCents: number,
  maxInstallments: number,
  minInstallmentInCents: number,
): InstallmentPlan {
  assertIntegerCents(totalInCents);
  const affordableInstallments =
    minInstallmentInCents > 0 ? Math.floor(totalInCents / minInstallmentInCents) : maxInstallments;
  const installments = Math.max(1, Math.min(maxInstallments, affordableInstallments));
  return {
    installments,
    installmentValueInCents: Math.ceil(totalInCents / installments),
  };
}

/** Parses user-typed BRL ("1.234,56" or "1234.56") into integer cents. */
export function parseCurrencyInputToCents(input: string): number | null {
  const sanitized = input.replace(/[^\d,.-]/g, '').trim();
  if (!sanitized) return null;
  const normalized = sanitized.includes(',')
    ? sanitized.replace(/\./g, '').replace(',', '.')
    : sanitized;
  const [integerPart = '0', decimalPart = ''] = normalized.split('.');
  if (!/^-?\d+$/.test(integerPart) || !/^\d{0,2}$/.test(decimalPart)) return null;
  const cents = Number(integerPart) * 100 + Number(decimalPart.padEnd(2, '0'));
  return Number.isSafeInteger(cents) && cents >= 0 ? cents : null;
}

/** Machine-readable amount with a dot separator, e.g. 8490 → "84.90" (schema.org, feeds). */
export function toDecimalString(valueInCents: number): string {
  return (valueInCents / 100).toFixed(2);
}

/** Up to R$ 999.999.999,99: more digits would not fit an amount the store handles. */
const MAX_MASKED_CURRENCY_DIGITS = 11;

/**
 * Currency mask for inputs: the typed digits fill the amount from the cents up, as on a card
 * machine ("14990" becomes "R$ 149,90"), so there is never a separator to type. Empty, or only
 * zeros, clears the field.
 */
export function maskCurrencyInput(input: string): string {
  const digits = input.replace(/\D/g, '').replace(/^0+/, '').slice(0, MAX_MASKED_CURRENCY_DIGITS);
  return digits === '' ? '' : formatCurrency(Number(digits));
}
