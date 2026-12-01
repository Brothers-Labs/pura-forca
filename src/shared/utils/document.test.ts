import { postalCodeSchema } from '@/features/shipping/models/shipping.schema';

import {
  formatCpf,
  formatInternationalPhone,
  formatPhone,
  formatPostalCode,
  isValidCpf,
  isValidPostalCode,
  maskCpf,
} from './document';

describe('CPF', () => {
  it('validates check digits', () => {
    expect(isValidCpf('529.982.247-25')).toBe(true);
    expect(isValidCpf('529.982.247-24')).toBe(false);
    expect(isValidCpf('111.111.111-11')).toBe(false);
    expect(isValidCpf('123')).toBe(false);
  });

  it('formats and masks', () => {
    expect(formatCpf('52998224725')).toBe('529.982.247-25');
    expect(maskCpf('52998224725')).toBe('***.982.***-**');
  });
});

describe('postal code (CEP)', () => {
  it('validates and formats', () => {
    expect(isValidPostalCode('01310-100')).toBe(true);
    expect(isValidPostalCode('0131010')).toBe(false);
    expect(formatPostalCode('01310100')).toBe('01310-100');
  });

  it('normalizes through the schema', () => {
    expect(postalCodeSchema.parse('01310-100')).toBe('01310100');
    expect(postalCodeSchema.safeParse('abc').success).toBe(false);
  });
});

describe('formatPhone', () => {
  it('formats landlines and mobiles', () => {
    expect(formatPhone('1133334444')).toBe('(11) 3333-4444');
    expect(formatPhone('11999990000')).toBe('(11) 99999-0000');
  });
});

describe('formatInternationalPhone', () => {
  it('applies the Brazilian mask after the country code', () => {
    expect(formatInternationalPhone('5547999658995')).toBe('+55 (47) 99965-8995');
    expect(formatInternationalPhone('554733334444')).toBe('+55 (47) 3333-4444');
  });

  it('keeps other countries as plain digits', () => {
    expect(formatInternationalPhone('351912345678')).toBe('+351912345678');
  });

  it('returns an empty string without digits', () => {
    expect(formatInternationalPhone('')).toBe('');
  });
});
