import { buildProduct } from '../../../../tests/factories/domain.factories';
import { buildProductStructuredData, listProductImageUrls } from './product-structured-data';

describe('buildProductStructuredData', () => {
  it('describes the offer in BRL with a dot-separated price and the canonical URL', () => {
    const data = buildProductStructuredData(
      buildProduct({
        slug: 'creatina-300g',
        name: 'Creatina 300g',
        categoryName: 'Creatina',
        pricing: { currency: 'BRL', priceInCents: 8490, compareAtPriceInCents: 9990 },
      }),
      'Pura Força Suplementos',
    );

    expect(data).toMatchObject({
      '@type': 'Product',
      name: 'Creatina 300g',
      category: 'Creatina',
      url: 'https://puraforca.com.br/produto/creatina-300g',
      offers: {
        '@type': 'Offer',
        url: 'https://puraforca.com.br/produto/creatina-300g',
        priceCurrency: 'BRL',
        price: '84.90',
        availability: 'https://schema.org/InStock',
        itemCondition: 'https://schema.org/NewCondition',
        seller: { '@type': 'Organization', name: 'Pura Força Suplementos' },
      },
    });
  });

  it.each([
    [{ availableQuantity: 0, status: 'out_of_stock' as const }, 'https://schema.org/OutOfStock'],
    [{ availableQuantity: 0, status: 'preorder' as const }, 'https://schema.org/PreOrder'],
  ])('maps inventory %j to %s', (inventory, availability) => {
    const data = buildProductStructuredData(buildProduct({ inventory }), 'Loja');

    expect(data.offers.availability).toBe(availability);
  });

  it('omits images that have no public URL instead of inventing one', () => {
    const product = buildProduct({
      images: [{ id: 'img', url: 'products/x.webp', alt: 'Produto', position: 1 }],
    });

    expect(listProductImageUrls(product)).toEqual([]);
    expect(buildProductStructuredData(product, 'Loja')).not.toHaveProperty('image');
  });

  it('keeps absolute image URLs in gallery order', () => {
    const product = buildProduct({
      images: [
        { id: 'b', url: 'https://cdn.test/b.webp', alt: 'B', position: 2 },
        { id: 'a', url: 'https://cdn.test/a.webp', alt: 'A', position: 1 },
      ],
    });

    expect(buildProductStructuredData(product, 'Loja').image).toEqual([
      'https://cdn.test/a.webp',
      'https://cdn.test/b.webp',
    ]);
  });
});
