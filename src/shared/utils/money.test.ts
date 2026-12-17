import {
  calculateInstallmentPlan,
  calculatePercentageOf,
  formatCurrency,
  maskCurrencyInput,
  parseCurrencyInputToCents,
  sumCents,
} from './money';

describe('formatCurrency', () => {
  it('formats integer cents as BRL', () => {
    expect(formatCurrency(14990)).toBe('R$ 149,90');
    expect(formatCurrency(0)).toBe('R$ 0,00');
    expect(formatCurrency(123456789)).toBe('R$ 1.234.567,89');
  });

  it('rejects fractional cents to prevent floating point money', () => {
    expect(() => formatCurrency(10.5)).toThrow(RangeError);
  });
});

describe('calculatePercentageOf', () => {
  it('rounds half up to the nearest cent', () => {
    expect(calculatePercentageOf(22470, 5)).toBe(1124);
    expect(calculatePercentageOf(14990, 10)).toBe(1499);
  });

  it('rejects percentages outside 0..100', () => {
    expect(() => calculatePercentageOf(1000, 101)).toThrow(RangeError);
    expect(() => calculatePercentageOf(1000, -1)).toThrow(RangeError);
  });
});

describe('calculateInstallmentPlan', () => {
  it('limits installments by the minimum installment value', () => {
    expect(calculateInstallmentPlan(14990, 12, 3000)).toEqual({
      installments: 4,
      installmentValueInCents: 3748,
    });
  });

  it('never returns less than one installment', () => {
    expect(calculateInstallmentPlan(1000, 12, 3000).installments).toBe(1);
  });

  it('rounds the installment value up so the total is never undercharged', () => {
    const plan = calculateInstallmentPlan(10000, 3, 100);
    expect(plan.installmentValueInCents * plan.installments).toBeGreaterThanOrEqual(10000);
  });
});

describe('parseCurrencyInputToCents', () => {
  it.each([
    ['149,90', 14990],
    ['1.234,56', 123456],
    ['1234.5', 123450],
    ['R$ 10', 1000],
  ])('parses %s', (input, expected) => {
    expect(parseCurrencyInputToCents(input)).toBe(expected);
  });

  it('returns null for invalid input', () => {
    expect(parseCurrencyInputToCents('abc')).toBeNull();
    expect(parseCurrencyInputToCents('1,234')).toBeNull();
  });
});

describe('maskCurrencyInput', () => {
  it.each([
    ['1', 'R$ 0,01'],
    ['14990', 'R$ 149,90'],
    ['123456', 'R$ 1.234,56'],
    ['R$ 149,905', 'R$ 1.499,05'],
    ['R$ 149,9', 'R$ 14,99'],
    ['149,90', 'R$ 149,90'],
    ['10esfsefsef', 'R$ 0,10'],
  ])('masks %s as %s', (input, expected) => {
    expect(maskCurrencyInput(input)).toBe(expected);
  });

  it('clears the field when there is no amount', () => {
    expect(maskCurrencyInput('')).toBe('');
    expect(maskCurrencyInput('abc')).toBe('');
    expect(maskCurrencyInput('R$ 0,0')).toBe('');
  });

  it('caps the amount at eleven digits', () => {
    expect(maskCurrencyInput('9999999999999')).toBe('R$ 999.999.999,99');
  });

  it('round-trips through parseCurrencyInputToCents', () => {
    expect(parseCurrencyInputToCents(maskCurrencyInput('123456'))).toBe(123456);
  });
});

describe('sumCents', () => {
  it('sums integer cents', () => {
    expect(sumCents([100, 250, 1])).toBe(351);
  });
});
