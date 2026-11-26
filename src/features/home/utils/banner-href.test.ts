import { resolveBannerHref } from './banner-href';

describe('resolveBannerHref', () => {
  it('maps data-driven actions to internal routes', () => {
    expect(resolveBannerHref({ type: 'category', target: 'whey-protein' })).toBe('/categorias/whey-protein');
    expect(resolveBannerHref({ type: 'product', target: 'creatina' })).toBe('/produto/creatina');
    expect(resolveBannerHref({ type: 'offers', target: 'x' })).toBe('/ofertas');
    expect(resolveBannerHref({ type: 'search', target: 'whey isolado' })).toEqual({
      pathname: '/busca',
      params: { q: 'whey isolado' },
    });
  });

  it('encodes path segments', () => {
    expect(resolveBannerHref({ type: 'brand', target: '../admin' })).toBe('/marcas/..%2Fadmin');
  });

  it('blocks external and protocol-relative targets (open redirect)', () => {
    expect(resolveBannerHref({ type: 'internal', target: '/parceiros' })).toBe('/parceiros');
    expect(resolveBannerHref({ type: 'internal', target: 'https://evil.example' })).toBe('/');
    expect(resolveBannerHref({ type: 'internal', target: '//evil.example' })).toBe('/');
    expect(resolveBannerHref({ type: 'internal', target: 'javascript:alert(1)' })).toBe('/');
  });
});
