import {
  productFormatSchema,
  productSortSchema,
  type ProductFormat,
  type ProductQuery,
  type ProductSort,
} from '@/features/products/models/product.schema';

/** Filter state reflected in the URL so filtered listings can be shared and reloaded. */
export interface CatalogFilters {
  readonly sort: ProductSort;
  readonly page: number;
  readonly brandSlugs: readonly string[];
  readonly manufacturerIds: readonly string[];
  readonly subcategorySlug: string | null;
  readonly flavors: readonly string[];
  readonly netWeights: readonly string[];
  readonly formats: readonly ProductFormat[];
  readonly minPriceInReais: number | null;
  readonly maxPriceInReais: number | null;
  readonly onlyAvailable: boolean;
  readonly onlyOnSale: boolean;
}

export type CatalogUrlParams = Readonly<Record<string, string | undefined>>;

const LIST_SEPARATOR = ',';
const MAX_LIST_ITEMS = 20;

export const defaultCatalogFilters: CatalogFilters = {
  sort: 'relevance',
  page: 1,
  brandSlugs: [],
  manufacturerIds: [],
  subcategorySlug: null,
  flavors: [],
  netWeights: [],
  formats: [],
  minPriceInReais: null,
  maxPriceInReais: null,
  onlyAvailable: false,
  onlyOnSale: false,
};

function readList(value: string | undefined): string[] {
  if (!value) return [];
  return value
    .split(LIST_SEPARATOR)
    .map((item) => item.trim())
    .filter(Boolean)
    .slice(0, MAX_LIST_ITEMS);
}

function readPositiveInteger(value: string | undefined): number | null {
  if (!value || !/^\d{1,7}$/.test(value)) return null;
  return Number(value);
}

/** Tolerant parser: unknown or malformed parameters are ignored instead of failing. */
export function parseCatalogParams(params: CatalogUrlParams): CatalogFilters {
  const sort = productSortSchema.safeParse(params.ordem);
  return {
    sort: sort.success ? sort.data : defaultCatalogFilters.sort,
    page: Math.max(1, readPositiveInteger(params.pagina) ?? 1),
    brandSlugs: readList(params.marca),
    manufacturerIds: readList(params.fabricante),
    subcategorySlug: params.subcategoria?.trim() || null,
    flavors: readList(params.sabor),
    netWeights: readList(params.peso),
    formats: readList(params.formato).flatMap((format) => {
      const parsed = productFormatSchema.safeParse(format);
      return parsed.success ? [parsed.data] : [];
    }),
    minPriceInReais: readPositiveInteger(params.precoMin),
    maxPriceInReais: readPositiveInteger(params.precoMax),
    onlyAvailable: params.disponivel === '1',
    onlyOnSale: params.promocao === '1',
  };
}

/** Serializes only non-default values to keep shared URLs short. */
export function toCatalogParams(filters: CatalogFilters): Record<string, string | undefined> {
  const list = (values: readonly string[]) =>
    values.length > 0 ? values.join(LIST_SEPARATOR) : undefined;
  return {
    ordem: filters.sort === defaultCatalogFilters.sort ? undefined : filters.sort,
    pagina: filters.page > 1 ? String(filters.page) : undefined,
    marca: list(filters.brandSlugs),
    fabricante: list(filters.manufacturerIds),
    subcategoria: filters.subcategorySlug ?? undefined,
    sabor: list(filters.flavors),
    peso: list(filters.netWeights),
    formato: list(filters.formats),
    precoMin: filters.minPriceInReais !== null ? String(filters.minPriceInReais) : undefined,
    precoMax: filters.maxPriceInReais !== null ? String(filters.maxPriceInReais) : undefined,
    disponivel: filters.onlyAvailable ? '1' : undefined,
    promocao: filters.onlyOnSale ? '1' : undefined,
  };
}

export function toProductQuery(
  filters: CatalogFilters,
  scope: Partial<ProductQuery>,
  pageSize: number,
): ProductQuery {
  return {
    ...scope,
    sort: filters.sort,
    page: filters.page,
    pageSize,
    brandSlugs:
      scope.brandSlugs ?? (filters.brandSlugs.length ? [...filters.brandSlugs] : undefined),
    manufacturerIds: filters.manufacturerIds.length ? [...filters.manufacturerIds] : undefined,
    subcategorySlug: filters.subcategorySlug ?? scope.subcategorySlug,
    flavors: filters.flavors.length ? [...filters.flavors] : undefined,
    netWeights: filters.netWeights.length ? [...filters.netWeights] : undefined,
    formats: filters.formats.length ? [...filters.formats] : undefined,
    minPriceInCents: filters.minPriceInReais !== null ? filters.minPriceInReais * 100 : undefined,
    maxPriceInCents: filters.maxPriceInReais !== null ? filters.maxPriceInReais * 100 : undefined,
    availability: filters.onlyAvailable ? 'in_stock' : undefined,
    onSale: scope.onSale ?? (filters.onlyOnSale || undefined),
  };
}

export function countActiveFilters(filters: CatalogFilters): number {
  return (
    filters.brandSlugs.length +
    filters.manufacturerIds.length +
    filters.flavors.length +
    filters.netWeights.length +
    filters.formats.length +
    (filters.subcategorySlug ? 1 : 0) +
    (filters.minPriceInReais !== null || filters.maxPriceInReais !== null ? 1 : 0) +
    (filters.onlyAvailable ? 1 : 0) +
    (filters.onlyOnSale ? 1 : 0)
  );
}
