import {
  buildRobots,
  buildSitemap,
  extractPageSeo,
  isPublishablePagePath,
  selectSitemapPages,
  type PageSeo,
} from './seo-files';

function page(overrides: Partial<PageSeo> = {}): PageSeo {
  return {
    canonicalUrl: 'https://loja.test/produtos',
    isIndexable: true,
    imageUrls: [],
    ...overrides,
  };
}

describe('isPublishablePagePath', () => {
  it.each([
    ['index.html', true],
    ['produto/creatina.html', true],
    ['atendimento/index.html', true],
    ['(store)/produto/creatina.html', false],
    ['produto/[slug].html', false],
    ['+not-found.html', false],
    ['_sitemap.html', false],
    ['produto\\[slug].html', false],
    ['robots.txt', false],
  ])('%s → %s', (path, expected) => {
    expect(isPublishablePagePath(path)).toBe(expected);
  });
});

describe('extractPageSeo', () => {
  it('reads canonical, robots and Open Graph images in any attribute order', () => {
    const html = [
      '<head><link href="https://loja.test/produto/a?x=1&amp;y=2" rel="canonical"/>',
      '<meta property="og:image" content="https://cdn.test/a.webp"/>',
      '<meta content="noindex, nofollow" name="robots"/></head>',
    ].join('');

    expect(extractPageSeo(html)).toEqual({
      canonicalUrl: 'https://loja.test/produto/a?x=1&y=2',
      isIndexable: false,
      imageUrls: ['https://cdn.test/a.webp'],
    });
  });

  it('treats a page without robots meta as indexable and without canonical as unknown', () => {
    expect(extractPageSeo('<html><head><title>x</title></head></html>')).toEqual({
      canonicalUrl: null,
      isIndexable: true,
      imageUrls: [],
    });
  });
});

describe('selectSitemapPages', () => {
  it('drops noindex, missing canonical, private areas and duplicates, sorted by URL', () => {
    const selected = selectSitemapPages([
      page({ canonicalUrl: 'https://loja.test/produtos' }),
      page({ canonicalUrl: 'https://loja.test/categorias/creatina' }),
      page({ canonicalUrl: 'https://loja.test/produtos' }),
      page({ canonicalUrl: 'https://loja.test/busca', isIndexable: false }),
      page({ canonicalUrl: null }),
      page({ canonicalUrl: 'https://loja.test/minha-conta' }),
      page({ canonicalUrl: 'https://loja.test/parceiros/painel/cupons' }),
      page({ canonicalUrl: 'https://loja.test/parceiros' }),
    ]);

    expect(selected.map((item) => item.canonicalUrl)).toEqual([
      'https://loja.test/categorias/creatina',
      'https://loja.test/parceiros',
      'https://loja.test/produtos',
    ]);
  });
});

describe('buildSitemap', () => {
  it('escapes URLs and lists page images', () => {
    const xml = buildSitemap([
      page({
        canonicalUrl: 'https://loja.test/produto/a&b',
        imageUrls: ['https://cdn.test/a.webp'],
      }),
    ]);

    expect(xml).toContain('<loc>https://loja.test/produto/a&amp;b</loc>');
    expect(xml).toContain(
      '<image:image><image:loc>https://cdn.test/a.webp</image:loc></image:image>',
    );
    expect(xml).toContain('xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"');
  });
});

describe('buildRobots', () => {
  it('blocks every crawler outside production', () => {
    expect(buildRobots({ siteUrl: 'https://loja.test/', isProduction: false })).toBe(
      'User-agent: *\nDisallow: /\n',
    );
  });

  it('allows the storefront in production and points to the sitemap', () => {
    const robots = buildRobots({ siteUrl: 'https://loja.test/', isProduction: true });

    expect(robots).toContain('Allow: /\n');
    expect(robots).toContain('Disallow: /checkout\n');
    expect(robots).toContain('Disallow: /minha-conta\n');
    expect(robots).toContain('Sitemap: https://loja.test/sitemap.xml\n');
    expect(robots).not.toContain('Disallow: /\n');
  });
});
