import { getAtPath, setAtPath } from './object-path';

describe('object path helpers', () => {
  const source = { pricing: { priceInCents: 100, currency: 'BRL' }, name: 'A' };

  it('reads nested values', () => {
    expect(getAtPath(source, 'pricing.priceInCents')).toBe(100);
    expect(getAtPath(source, 'missing.value')).toBeUndefined();
  });

  it('writes nested values immutably', () => {
    const next = setAtPath(source, 'pricing.priceInCents', 200);
    expect(next.pricing).toEqual({ priceInCents: 200, currency: 'BRL' });
    expect(source.pricing.priceInCents).toBe(100);
    expect(next.name).toBe('A');
  });
});
