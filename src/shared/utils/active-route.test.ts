import { findActiveHref } from './active-route';

const accountHrefs = [
  '/minha-conta',
  '/minha-conta/enderecos',
  '/minha-conta/pedidos',
  '/favoritos',
];

describe('findActiveHref', () => {
  it('matches the exact path', () => {
    expect(findActiveHref('/minha-conta', accountHrefs)).toBe('/minha-conta');
    expect(findActiveHref('/favoritos', accountHrefs)).toBe('/favoritos');
  });

  it('prefers the longest parent of a nested path', () => {
    expect(findActiveHref('/minha-conta/pedidos/ord_1', accountHrefs)).toBe('/minha-conta/pedidos');
  });

  it('does not match a sibling that only shares a prefix of characters', () => {
    expect(findActiveHref('/minha-contato', accountHrefs)).toBeNull();
  });

  it('returns null outside the navigation', () => {
    expect(findActiveHref('/produtos', accountHrefs)).toBeNull();
  });
});
