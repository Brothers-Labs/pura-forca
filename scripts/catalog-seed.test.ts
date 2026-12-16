import { buildCatalogSeed, idOf, type CatalogSource } from './catalog-seed';

const product: CatalogSource['products'][number] = {
  id: 'prd_1',
  sku: 'PF-1',
  slug: 'creatina-300g',
  name: "Creatina D'Ouro 300g",
  shortDescription: 'Creatina pura.',
  description: 'Creatina pura.',
  brandId: 'brand_1',
  manufacturerId: 'manufacturer_1',
  categoryId: 'cat_1',
  pricing: { priceInCents: 9990, compareAtPriceInCents: null },
  inventory: { availableQuantity: 30 },
  images: [{ id: 'img_1', url: 'products/creatina-1.webp', alt: 'Embalagem', position: 1 }],
  dimensions: { weightInGrams: 400, heightInCm: 14, widthInCm: 11, lengthInCm: 11 },
  specifications: { netWeight: '300g', format: 'powder', flavor: 'Neutro', servings: 100 },
  nutritionFacts: null,
  labelContent: { ingredients: 'Creatina.', usage: null, warnings: null },
  authenticity: {
    verified: false,
    manufacturerUrl: null,
    originDescription: null,
    batchInformation: null,
  },
  flags: { featured: true, newRelease: false, bestSeller: false, active: true },
  tags: ['creatina'],
  seo: { title: 'Creatina', description: 'Creatina.' },
  createdAt: '2026-11-30T00:00:00.000Z',
  updatedAt: '2026-11-30T00:00:00.000Z',
};

const source: CatalogSource = {
  categories: [
    {
      id: 'cat_1',
      slug: 'creatina',
      name: 'Creatina',
      description: null,
      parentId: null,
      position: 1,
      active: true,
    },
  ],
  manufacturers: [{ id: 'manufacturer_1', name: 'Fábrica', website: null, active: true }],
  brands: [
    {
      id: 'brand_1',
      slug: 'marca',
      name: 'Marca',
      manufacturerId: 'manufacturer_1',
      logoUrl: null,
      active: true,
    },
  ],
  products: [product],
  variants: [],
};

describe('buildCatalogSeed', () => {
  it('imports everything in one transaction without overwriting existing rows', () => {
    const sql = buildCatalogSeed(source);
    expect(sql).toMatch(/^-- Catalog imported/);
    expect(sql).toContain('BEGIN;');
    expect(sql.trimEnd().endsWith('COMMIT;')).toBe(true);
    expect(sql.match(/ON CONFLICT \("id"\) DO NOTHING;/g)).toHaveLength(6);
    expect(sql).toContain('ON CONFLICT ("variant_id") DO NOTHING;');
  });

  it('sells a product without listed variants as a single variant with its stock', () => {
    const sql = buildCatalogSeed(source);
    const variantId = idOf('prd_1_default').sql;
    expect(sql).toContain(`(${variantId}, ${idOf('prd_1').sql}, 'PF-1', '300g'`);
    expect(sql).toContain(`(${variantId}, 30, 0)`);
  });

  it('escapes quotes in text values', () => {
    expect(buildCatalogSeed(source)).toContain("'Creatina D''Ouro 300g'");
  });

  it('keeps listed variants, inheriting the product price when they have none', () => {
    const sql = buildCatalogSeed({
      ...source,
      variants: [
        {
          id: 'var_1',
          productId: 'prd_1',
          sku: 'PF-1-LARANJA',
          name: 'Laranja',
          attributes: { flavor: 'Laranja', size: '300g' },
          priceInCents: null,
          inventory: { availableQuantity: 0 },
          active: true,
        },
      ],
    });
    expect(sql).not.toContain(idOf('prd_1_default').sql);
    expect(sql).toContain(
      `'PF-1-LARANJA', 'Laranja', '{"flavor":"Laranja","size":"300g"}'::jsonb, 9990`,
    );
    expect(sql).toContain(`(${idOf('var_1').sql}, 0, 0)`);
  });

  it('fails when a product references an unknown record', () => {
    expect(() =>
      buildCatalogSeed({ ...source, products: [{ ...product, brandId: 'brand_x' }] }),
    ).toThrow('brand brand_x');
  });
});
