/**
 * Builds the SQL that imports the catalog kept in src/mocks/data into Supabase. Kept free of
 * imports so Node runs it directly (type stripping) and Jest tests it without a bundler.
 *
 * Rows get deterministic ids (`md5(<mock id>)::uuid`) and are inserted with ON CONFLICT DO
 * NOTHING: re-running the seed never duplicates a row nor overwrites prices, stock or anything
 * edited afterwards. The whole import runs in one transaction.
 */

interface SourceCategory {
  readonly id: string;
  readonly slug: string;
  readonly name: string;
  readonly description: string | null;
  readonly parentId: string | null;
  readonly position: number;
  readonly active: boolean;
}

interface SourceManufacturer {
  readonly id: string;
  readonly name: string;
  readonly website: string | null;
  readonly active: boolean;
}

interface SourceBrand {
  readonly id: string;
  readonly slug: string;
  readonly name: string;
  readonly manufacturerId: string;
  readonly logoUrl: string | null;
  readonly active: boolean;
}

interface SourceInventory {
  readonly availableQuantity: number;
}

interface SourceVariant {
  readonly id: string;
  readonly productId: string;
  readonly sku: string;
  readonly name: string;
  readonly attributes: { readonly flavor: string | null; readonly size: string | null };
  readonly priceInCents: number | null;
  readonly inventory: SourceInventory;
  readonly active: boolean;
}

interface SourceProduct {
  readonly id: string;
  readonly sku: string;
  readonly slug: string;
  readonly name: string;
  readonly shortDescription: string;
  readonly description: string;
  readonly brandId: string;
  readonly manufacturerId: string;
  readonly categoryId: string;
  readonly pricing: {
    readonly priceInCents: number;
    readonly compareAtPriceInCents: number | null;
  };
  readonly inventory: SourceInventory;
  readonly images: readonly {
    readonly id: string;
    readonly url: string;
    readonly alt: string;
    readonly position: number;
  }[];
  readonly dimensions: {
    readonly weightInGrams: number;
    readonly heightInCm: number;
    readonly widthInCm: number;
    readonly lengthInCm: number;
  };
  readonly specifications: {
    readonly netWeight: string;
    readonly format: string;
    readonly flavor: string | null;
    readonly servings: number | null;
  };
  readonly nutritionFacts: unknown;
  readonly labelContent: {
    readonly ingredients: string | null;
    readonly usage: string | null;
    readonly warnings: string | null;
  };
  readonly authenticity: {
    readonly verified: boolean;
    readonly manufacturerUrl: string | null;
    readonly originDescription: string | null;
    readonly batchInformation: string | null;
  };
  readonly flags: {
    readonly featured: boolean;
    readonly newRelease: boolean;
    readonly bestSeller: boolean;
    readonly active: boolean;
  };
  readonly tags: readonly string[];
  readonly seo: { readonly title: string; readonly description: string };
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface CatalogSource {
  readonly categories: readonly SourceCategory[];
  readonly manufacturers: readonly SourceManufacturer[];
  readonly brands: readonly SourceBrand[];
  readonly products: readonly SourceProduct[];
  readonly variants: readonly SourceVariant[];
}

type SqlValue = string | number | boolean | null;

/** Plain SQL text; marks values that are already SQL expressions and must not be quoted. */
interface SqlExpression {
  readonly sql: string;
}

function literal(value: SqlValue | SqlExpression): string {
  if (value === null) return 'NULL';
  if (typeof value === 'object') return value.sql;
  if (typeof value === 'boolean') return value ? 'true' : 'false';
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) throw new Error(`Invalid number in the catalog: ${value}`);
    return String(value);
  }
  return `'${value.replaceAll("'", "''")}'`;
}

/** Deterministic uuid for a mock id, computed by the database. */
export function idOf(sourceId: string): SqlExpression {
  return { sql: `md5(${literal(`pura-forca:${sourceId}`)})::uuid` };
}

function jsonb(value: unknown): SqlExpression {
  return { sql: `${literal(JSON.stringify(value))}::jsonb` };
}

function insert(
  table: string,
  columns: readonly string[],
  rows: readonly (readonly (SqlValue | SqlExpression)[])[],
  conflictTarget: string,
): string {
  if (rows.length === 0) return '';
  const values = rows.map((row) => `  (${row.map(literal).join(', ')})`).join(',\n');
  return (
    `INSERT INTO "public"."${table}" (${columns.map((column) => `"${column}"`).join(', ')}) VALUES\n` +
    `${values}\nON CONFLICT (${conflictTarget}) DO NOTHING;\n`
  );
}

/** One sellable row per choice; a product without listed variants sells as a single variant. */
function variantsOf(product: SourceProduct, variants: readonly SourceVariant[]): SourceVariant[] {
  const listed = variants.filter((variant) => variant.productId === product.id);
  if (listed.length > 0) return listed;
  return [
    {
      id: `${product.id}_default`,
      productId: product.id,
      sku: product.sku,
      name: product.specifications.netWeight,
      attributes: { flavor: product.specifications.flavor, size: product.specifications.netWeight },
      priceInCents: product.pricing.priceInCents,
      inventory: product.inventory,
      active: true,
    },
  ];
}

function assertReferences(source: CatalogSource): void {
  const ids = (items: readonly { id: string }[]) => new Set(items.map((item) => item.id));
  const categories = ids(source.categories);
  const brands = ids(source.brands);
  const manufacturers = ids(source.manufacturers);
  const products = ids(source.products);
  const missing = [
    ...source.products.flatMap((product) => [
      categories.has(product.categoryId) ? null : `category ${product.categoryId}`,
      brands.has(product.brandId) ? null : `brand ${product.brandId}`,
      manufacturers.has(product.manufacturerId) ? null : `manufacturer ${product.manufacturerId}`,
    ]),
    ...source.variants.map((variant) =>
      products.has(variant.productId) ? null : `product ${variant.productId}`,
    ),
  ].filter((reference) => reference !== null);
  if (missing.length > 0) {
    throw new Error(`The catalog references unknown records: ${missing.join(', ')}.`);
  }
}

export function buildCatalogSeed(source: CatalogSource): string {
  assertReferences(source);
  const sellable = source.products.map((product) => ({
    product,
    variants: variantsOf(product, source.variants),
  }));

  const statements = [
    insert(
      'manufacturers',
      ['id', 'name', 'website_url', 'active'],
      source.manufacturers.map((item) => [idOf(item.id), item.name, item.website, item.active]),
      '"id"',
    ),
    insert(
      'categories',
      ['id', 'parent_id', 'slug', 'name', 'description', 'active', 'position'],
      // Parents first, so every parent_id already exists when its children are inserted.
      [...source.categories]
        .sort((a, b) => Number(a.parentId !== null) - Number(b.parentId !== null))
        .map((item) => [
          idOf(item.id),
          item.parentId ? idOf(item.parentId) : null,
          item.slug,
          item.name,
          item.description,
          item.active,
          item.position,
        ]),
      '"id"',
    ),
    insert(
      'brands',
      ['id', 'manufacturer_id', 'name', 'slug', 'logo_url', 'active'],
      source.brands.map((item) => [
        idOf(item.id),
        idOf(item.manufacturerId),
        item.name,
        item.slug,
        item.logoUrl,
        item.active,
      ]),
      '"id"',
    ),
    insert(
      'products',
      [
        'id',
        'category_id',
        'brand_id',
        'manufacturer_id',
        'slug',
        'name',
        'short_description',
        'description',
        'specifications',
        'nutrition_facts',
        'manufacturer_url',
        'authenticity_verified',
        'featured',
        'new_release',
        'best_seller',
        'active',
        'seo_title',
        'seo_description',
        'created_at',
        'updated_at',
      ],
      source.products.map((item) => [
        idOf(item.id),
        idOf(item.categoryId),
        idOf(item.brandId),
        idOf(item.manufacturerId),
        item.slug,
        item.name,
        item.shortDescription,
        item.description,
        jsonb({
          ...item.specifications,
          ingredients: item.labelContent.ingredients,
          usage: item.labelContent.usage,
          warnings: item.labelContent.warnings,
          originDescription: item.authenticity.originDescription,
          batchInformation: item.authenticity.batchInformation,
          tags: item.tags,
        }),
        jsonb(item.nutritionFacts ?? {}),
        item.authenticity.manufacturerUrl,
        item.authenticity.verified,
        item.flags.featured,
        item.flags.newRelease,
        item.flags.bestSeller,
        item.flags.active,
        item.seo.title,
        item.seo.description,
        item.createdAt,
        item.updatedAt,
      ]),
      '"id"',
    ),
    insert(
      'product_variants',
      [
        'id',
        'product_id',
        'sku',
        'name',
        'attributes',
        'price_cents',
        'compare_at_price_cents',
        'weight_grams',
        'height_cm',
        'width_cm',
        'length_cm',
        'active',
      ],
      sellable.flatMap(({ product, variants }) =>
        variants.map((variant) => [
          idOf(variant.id),
          idOf(product.id),
          variant.sku,
          variant.name,
          jsonb(variant.attributes),
          variant.priceInCents ?? product.pricing.priceInCents,
          product.pricing.compareAtPriceInCents,
          product.dimensions.weightInGrams,
          product.dimensions.heightInCm,
          product.dimensions.widthInCm,
          product.dimensions.lengthInCm,
          variant.active,
        ]),
      ),
      '"id"',
    ),
    insert(
      'product_images',
      ['id', 'product_id', 'url', 'alt', 'position'],
      source.products.flatMap((product) =>
        product.images.map((image) => [
          idOf(image.id),
          idOf(product.id),
          image.url,
          image.alt,
          image.position,
        ]),
      ),
      '"id"',
    ),
    insert(
      'inventory',
      ['variant_id', 'on_hand', 'reserved'],
      sellable.flatMap(({ variants }) =>
        variants.map((variant) => [idOf(variant.id), variant.inventory.availableQuantity, 0]),
      ),
      '"variant_id"',
    ),
  ];

  return [
    '-- Catalog imported from src/mocks/data: categories, brands, manufacturers, products, variants,',
    '-- photos and stock. Generated by scripts/generate-catalog-seed.mjs; do not edit by hand.',
    '-- Existing rows are kept, so prices, stock and edits made afterwards survive a re-run.',
    'BEGIN;',
    '',
    ...statements.filter(Boolean),
    'COMMIT;',
    '',
  ].join('\n');
}
