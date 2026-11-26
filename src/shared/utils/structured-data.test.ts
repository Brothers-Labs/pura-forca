import {
  buildBreadcrumbList,
  buildOrganization,
  buildWebSite,
  serializeStructuredData,
  withSchemaContext,
} from './structured-data';

describe('structured data', () => {
  it('numbers breadcrumb items and omits the URL of the current page', () => {
    expect(
      buildBreadcrumbList([
        { label: 'Início', url: 'https://loja.test/' },
        { label: 'Creatina', url: null },
      ]),
    ).toEqual({
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Início', item: 'https://loja.test/' },
        { '@type': 'ListItem', position: 2, name: 'Creatina' },
      ],
    });
  });

  it('drops intermediate levels without a page and renumbers the rest', () => {
    expect(
      buildBreadcrumbList([
        { label: 'Início', url: 'https://loja.test/' },
        { label: 'Marcas', url: null },
        { label: 'Growth', url: null },
      ]).itemListElement,
    ).toEqual([
      { '@type': 'ListItem', position: 1, name: 'Início', item: 'https://loja.test/' },
      { '@type': 'ListItem', position: 2, name: 'Growth' },
    ]);
  });

  it('declares the site name and language', () => {
    expect(buildWebSite({ name: 'Loja', siteUrl: 'https://loja.test/' })).toEqual({
      '@type': 'WebSite',
      name: 'Loja',
      url: 'https://loja.test/',
      inLanguage: 'pt-BR',
    });
  });

  it('omits optional organization fields that are empty', () => {
    expect(
      buildOrganization({
        name: 'Loja',
        siteUrl: 'https://loja.test/',
        logoUrl: 'https://loja.test/logo.webp',
        slogan: null,
        sameAs: [],
      }),
    ).toEqual({
      '@type': 'Organization',
      name: 'Loja',
      url: 'https://loja.test/',
      logo: 'https://loja.test/logo.webp',
    });
  });

  it('escapes "<" so the payload cannot close its script element', () => {
    const json = serializeStructuredData(
      withSchemaContext(
        buildWebSite({ name: '</script><script>alert(1)', siteUrl: 'https://loja.test' }),
      ),
    );

    expect(json).not.toContain('</script>');
    expect(JSON.parse(json)).toMatchObject({
      '@context': 'https://schema.org',
      name: '</script><script>alert(1)',
    });
  });
});
