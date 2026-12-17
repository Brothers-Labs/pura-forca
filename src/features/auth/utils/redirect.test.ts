import { resolveBackendCapabilities } from '@/core/config/backend-capabilities';

import { resolvePostLoginPath, sanitizeRedirect } from './redirect';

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

describe('resolvePostLoginPath', () => {
  const fullCapabilities = resolveBackendCapabilities('mock');

  it('sends administrators to the admin dashboard', () => {
    expect(resolvePostLoginPath(undefined, 'admin', fullCapabilities)).toBe('/admin');
    expect(resolvePostLoginPath('//evil.example', 'admin', fullCapabilities)).toBe('/admin');
  });

  it('sends customers and partners to their account', () => {
    expect(resolvePostLoginPath(undefined, 'customer', fullCapabilities)).toBe('/minha-conta');
    expect(resolvePostLoginPath(undefined, 'partner', fullCapabilities)).toBe('/minha-conta');
  });

  it('keeps the page that asked for the login', () => {
    expect(resolvePostLoginPath('/admin/pedidos', 'admin', fullCapabilities)).toBe(
      '/admin/pedidos',
    );
    expect(resolvePostLoginPath('/checkout', 'customer', fullCapabilities)).toBe('/checkout');
  });
});
