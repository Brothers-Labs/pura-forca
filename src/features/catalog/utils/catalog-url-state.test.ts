import {
  countActiveFilters,
  defaultCatalogFilters,
  parseCatalogParams,
  toCatalogParams,
  toProductQuery,
} from './catalog-url-state';

describe('catalog URL state', () => {
  it('round-trips filters through URL parameters', () => {
    const filters = {
      ...defaultCatalogFilters,
      sort: 'price_asc' as const,
      page: 2,
      brandSlugs: ['dux-nutrition', 'growth-supplements'],
      formats: ['powder' as const],
      minPriceInReais: 50,
      onlyOnSale: true,
    };
    expect(parseCatalogParams(toCatalogParams(filters))).toEqual(filters);
  });

  it('omits default values to keep URLs short', () => {
    const params = toCatalogParams(defaultCatalogFilters);
    expect(Object.values(params).every((value) => value === undefined)).toBe(true);
  });

  it('ignores malformed parameters', () => {
    const filters = parseCatalogParams({
      ordem: 'hack',
      pagina: '-3',
      formato: 'powder,<script>',
      precoMin: '10.5',
    });
    expect(filters.sort).toBe('relevance');
    expect(filters.page).toBe(1);
    expect(filters.formats).toEqual(['powder']);
    expect(filters.minPriceInReais).toBeNull();
  });

  it('converts reais to integer cents for the query and keeps scope precedence', () => {
    const query = toProductQuery(
      { ...defaultCatalogFilters, minPriceInReais: 100, maxPriceInReais: 200, onlyAvailable: true },
      { categorySlug: 'creatina' },
      20,
    );
    expect(query).toMatchObject({
      categorySlug: 'creatina',
      minPriceInCents: 10000,
      maxPriceInCents: 20000,
      availability: 'in_stock',
      pageSize: 20,
    });
  });

  it('counts active filters', () => {
    expect(
      countActiveFilters({ ...defaultCatalogFilters, brandSlugs: ['a', 'b'], onlyOnSale: true }),
    ).toBe(3);
  });
});
