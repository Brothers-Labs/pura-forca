import type { Category } from '@/features/catalog/models/catalog.schema';
import { normalizeForSearch } from '@/shared/utils/text';

import type {
  Product,
  ProductFacetOption,
  ProductFacets,
  ProductFormat,
  ProductQuery,
  ProductSort,
} from '../models/product.schema';
import { isProductOnSale } from './product-pricing';
import { expandSearchTerms } from './search-synonyms';

export const DEFAULT_PAGE_SIZE = 20;

const formatLabels: Readonly<Record<ProductFormat, string>> = {
  powder: 'Pó',
  capsule: 'Cápsulas',
  tablet: 'Comprimidos',
  liquid: 'Líquido',
  bar: 'Barra',
  gummy: 'Goma',
  accessory: 'Acessório',
};

export function getFormatLabel(format: ProductFormat): string {
  return formatLabels[format];
}

type ProductPredicate = (product: Product) => boolean;

/** Every term must match, either literally or through one of its synonyms. */
function matchesSearch(product: Product, search: string): boolean {
  const searchableText = normalizeForSearch(
    [product.name, product.brandName, product.categoryName, product.sku, ...product.tags].join(' '),
  );
  return expandSearchTerms(search).every((alternatives) =>
    alternatives.some((term) => searchableText.includes(term)),
  );
}

function matchesAny(
  allowed: readonly string[] | undefined,
  values: readonly (string | null)[],
): boolean {
  if (!allowed || allowed.length === 0) return true;
  return values.some((value) => value !== null && allowed.includes(value));
}

function getProductFlavors(product: Product): (string | null)[] {
  return [
    product.specifications.flavor,
    ...product.variants.map((variant) => variant.attributes.flavor),
  ];
}

function buildBasePredicates(query: ProductQuery, categories: readonly Category[]) {
  const categoryId = query.categorySlug
    ? (categories.find((category) => category.slug === query.categorySlug)?.id ?? null)
    : undefined;

  const predicates: ProductPredicate[] = [
    (product) => product.flags.active,
    (product) => !query.search || matchesSearch(product, query.search),
    (product) => categoryId === undefined || product.categoryId === categoryId,
    (product) => !query.flag || product.flags[query.flag],
    (product) => !query.onSale || isProductOnSale(product),
    (product) => !query.ids || query.ids.includes(product.id),
    (product) => query.availability !== 'in_stock' || product.inventory.status !== 'out_of_stock',
    (product) =>
      query.minPriceInCents === undefined || product.pricing.priceInCents >= query.minPriceInCents,
    (product) =>
      query.maxPriceInCents === undefined || product.pricing.priceInCents <= query.maxPriceInCents,
  ];
  return predicates;
}

/**
 * Facet filters are kept apart from the base filters because each facet's option counts
 * must ignore its own selection; otherwise picking one brand would hide all the others.
 */
function buildFacetPredicates(query: ProductQuery, categorySlugById: ReadonlyMap<string, string>) {
  return {
    brands: (product: Product) => matchesAny(query.brandSlugs, [product.brandSlug]),
    manufacturers: (product: Product) =>
      matchesAny(query.manufacturerIds, [product.manufacturerId]),
    subcategories: (product: Product) =>
      matchesAny(query.subcategorySlug ? [query.subcategorySlug] : undefined, [
        categorySlugById.get(product.subcategoryId ?? '') ?? null,
      ]),
    flavors: (product: Product) => matchesAny(query.flavors, getProductFlavors(product)),
    netWeights: (product: Product) =>
      matchesAny(query.netWeights, [product.specifications.netWeight]),
    formats: (product: Product) => matchesAny(query.formats, [product.specifications.format]),
  } satisfies Record<string, ProductPredicate>;
}

type FacetKey = keyof ReturnType<typeof buildFacetPredicates>;

const sorters: Readonly<Record<ProductSort, (a: Product, b: Product) => number>> = {
  relevance: (a, b) =>
    Number(b.flags.featured) - Number(a.flags.featured) || b.salesCount - a.salesCount,
  price_asc: (a, b) => a.pricing.priceInCents - b.pricing.priceInCents,
  price_desc: (a, b) => b.pricing.priceInCents - a.pricing.priceInCents,
  best_sellers: (a, b) => b.salesCount - a.salesCount,
  newest: (a, b) => b.createdAt.localeCompare(a.createdAt),
  name_asc: (a, b) => a.name.localeCompare(b.name, 'pt-BR'),
};

/** Out-of-stock items always sink to the end so shoppers see what they can buy first. */
export function sortProducts(products: readonly Product[], sort: ProductSort): Product[] {
  return [...products].sort((a, b) => {
    const stockOrder =
      Number(a.inventory.status === 'out_of_stock') - Number(b.inventory.status === 'out_of_stock');
    return stockOrder || sorters[sort](a, b);
  });
}

function countOptions(
  products: readonly Product[],
  pickValues: (product: Product) => readonly (string | null)[],
  labelOf: (value: string) => string,
): ProductFacetOption[] {
  const counts = new Map<string, number>();
  for (const product of products) {
    for (const value of new Set(pickValues(product))) {
      if (value) counts.set(value, (counts.get(value) ?? 0) + 1);
    }
  }
  return [...counts.entries()]
    .map(([value, count]) => ({ value, label: labelOf(value), count }))
    .sort((a, b) => a.label.localeCompare(b.label, 'pt-BR'));
}

export interface ProductQueryOutcome {
  readonly items: readonly Product[];
  readonly facets: ProductFacets;
}

/** Reference implementation of GET /products filtering, used by the mock backend. */
export function queryProducts(
  products: readonly Product[],
  query: ProductQuery,
  categories: readonly Category[],
): ProductQueryOutcome {
  const basePredicates = buildBasePredicates(query, categories);
  const baseMatches = products.filter((product) => basePredicates.every((test) => test(product)));

  const categorySlugById = new Map(categories.map((category) => [category.id, category.slug]));
  const categoryNameBySlug = new Map(categories.map((category) => [category.slug, category.name]));
  const facetPredicates = buildFacetPredicates(query, categorySlugById);
  const facetKeys = Object.keys(facetPredicates) as FacetKey[];

  const matchesFacetsExcept = (product: Product, excluded: FacetKey | null) =>
    facetKeys.every((key) => key === excluded || facetPredicates[key](product));
  const poolIgnoring = (key: FacetKey) =>
    baseMatches.filter((product) => matchesFacetsExcept(product, key));

  const items = baseMatches.filter((product) => matchesFacetsExcept(product, null));
  const brandNameBySlug = new Map(
    products.map((product) => [product.brandSlug, product.brandName]),
  );
  const manufacturerNameById = new Map(
    products.map((product) => [product.manufacturerId, product.manufacturerName]),
  );
  const prices = baseMatches.map((product) => product.pricing.priceInCents);
  const identity = (value: string) => value;

  return {
    items: sortProducts(items, query.sort ?? 'relevance'),
    facets: {
      brands: countOptions(
        poolIgnoring('brands'),
        (product) => [product.brandSlug],
        (slug) => brandNameBySlug.get(slug) ?? slug,
      ),
      manufacturers: countOptions(
        poolIgnoring('manufacturers'),
        (product) => [product.manufacturerId],
        (id) => manufacturerNameById.get(id) ?? id,
      ),
      subcategories: countOptions(
        poolIgnoring('subcategories'),
        (product) => [categorySlugById.get(product.subcategoryId ?? '') ?? null],
        (slug) => categoryNameBySlug.get(slug) ?? slug,
      ),
      flavors: countOptions(poolIgnoring('flavors'), getProductFlavors, identity),
      netWeights: countOptions(
        poolIgnoring('netWeights'),
        (product) => [product.specifications.netWeight],
        identity,
      ),
      formats: countOptions(
        poolIgnoring('formats'),
        (product) => [product.specifications.format],
        (format) => formatLabels[format as ProductFormat] ?? format,
      ),
      priceRangeInCents: {
        min: prices.length > 0 ? Math.min(...prices) : 0,
        max: prices.length > 0 ? Math.max(...prices) : 0,
      },
    },
  };
}
