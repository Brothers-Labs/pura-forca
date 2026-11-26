import { sanitizeRedirect } from './redirect';

describe('sanitizeRedirect', () => {
  it('accepts internal paths', () => {
    expect(sanitizeRedirect('/checkout')).toBe('/checkout');
    expect(sanitizeRedirect('/parceiros/painel')).toBe('/parceiros/painel');
  });

  it('falls back for external, protocol-relative or invalid values', () => {
    expect(sanitizeRedirect('https://evil.example')).toBe('/minha-conta');
    expect(sanitizeRedirect('//evil.example')).toBe('/minha-conta');
    expect(sanitizeRedirect(undefined)).toBe('/minha-conta');
    expect(sanitizeRedirect('/a?next=//x')).toBe('/minha-conta');
  });
});
