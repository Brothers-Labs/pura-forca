import type { Category } from '@/features/catalog/models/catalog.schema';

import { buildProduct } from '../../../../tests/factories/domain.factories';

import { queryProducts, sortProducts } from './product-query';

const categories: Category[] = [
  {
    id: 'cat_whey',
    slug: 'whey-protein',
    name: 'Whey Protein',
    description: null,
    parentId: null,
    position: 1,
    showInMenu: true,
    active: true,
    seo: { title: 'Whey', description: 'Whey' },
  },
];

const whey = buildProduct({
  id: 'p1',
  name: 'Whey Protein Concentrado',
  categoryId: 'cat_whey',
  brandSlug: 'dux',
  brandName: 'DUX',
  pricing: { currency: 'BRL', priceInCents: 14990, compareAtPriceInCents: 16990 },
  salesCount: 10,
});
const creatine = buildProduct({
  id: 'p2',
  name: 'Creatina Monohidratada',
  brandSlug: 'max',
  brandName: 'Max',
  pricing: { currency: 'BRL', priceInCents: 9990, compareAtPriceInCents: null },
  salesCount: 50,
  tags: ['proteína'],
});
const soldOut = buildProduct({
  id: 'p3',
  name: 'Isolado esgotado',
  inventory: { availableQuantity: 0, status: 'out_of_stock' },
  salesCount: 99,
});
const inactive = buildProduct({
  id: 'p4',
  flags: { featured: false, newRelease: false, bestSeller: false, active: false },
});
const products = [whey, creatine, soldOut, inactive];

const ids = (result: ReturnType<typeof queryProducts>) => result.items.map((product) => product.id);

describe('queryProducts', () => {
  it('excludes inactive products', () => {
    expect(ids(queryProducts(products, {}, categories))).not.toContain('p4');
  });

  it('searches ignoring accents and case', () => {
    expect(ids(queryProducts(products, { search: 'MONOHIDRATADA' }, categories))).toEqual(['p2']);
    expect(ids(queryProducts(products, { search: 'proteína' }, categories))).toContain('p2');
  });

  it('matches synonyms, but still requires every term', () => {
    expect(ids(queryProducts(products, { search: 'proteina' }, categories)).sort()).toEqual([
      'p1',
      'p2',
    ]);
    expect(ids(queryProducts(products, { search: 'creatine' }, categories))).toEqual(['p2']);
    expect(ids(queryProducts(products, { search: 'protein dux' }, categories))).toEqual(['p1']);
  });

  it('filters by category slug, sale and availability', () => {
    expect(ids(queryProducts(products, { categorySlug: 'whey-protein' }, categories))).toEqual([
      'p1',
    ]);
    expect(ids(queryProducts(products, { onSale: true }, categories))).toEqual(['p1']);
    expect(ids(queryProducts(products, { availability: 'in_stock' }, categories))).not.toContain(
      'p3',
    );
  });

  it('keeps facet options of the active facet selectable', () => {
    const result = queryProducts(products, { brandSlugs: ['dux'] }, categories);
    expect(ids(result)).toEqual(['p1']);
    expect(result.facets.brands.map((option) => option.value)).toEqual(
      expect.arrayContaining(['dux', 'max']),
    );
  });

  it('filters by price range in cents', () => {
    const result = queryProducts(
      products,
      { minPriceInCents: 12000, maxPriceInCents: 15000 },
      categories,
    );
    expect(ids(result)).toEqual(['p1']);
  });
});

describe('sortProducts', () => {
  it('sorts by price and always pushes out-of-stock items last', () => {
    expect(
      sortProducts([soldOut, whey, creatine], 'price_asc').map((product) => product.id),
    ).toEqual(['p2', 'p1', 'p3']);
    expect(
      sortProducts([soldOut, whey, creatine], 'best_sellers').map((product) => product.id),
    ).toEqual(['p2', 'p1', 'p3']);
  });
});
