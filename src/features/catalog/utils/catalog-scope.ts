import type { ProductQuery } from '@/features/products/models/product.schema';
import { DEFAULT_PAGE_SIZE } from '@/features/products/utils/product-query';

import type { Brand, Category } from '../models/catalog.schema';
import type { CategoryTree } from '../services/catalog.service';
import { parseCatalogParams, toProductQuery } from './catalog-url-state';

export type CatalogScope = Partial<ProductQuery>;

export const allProductsScope: CatalogScope = {};
export const offersScope: CatalogScope = { onSale: true };

export interface CategoryPage {
  readonly category: Category;
  readonly parent: Category | null;
  readonly scope: CatalogScope;
}

/** A subcategory lists its own products inside the parent category. */
export function resolveCategoryPage(tree: CategoryTree, slug: string): CategoryPage | null {
  const category = tree.all.find((item) => item.slug === slug);
  if (!category) return null;
  const parent = category.parentId
    ? (tree.all.find((item) => item.id === category.parentId) ?? null)
    : null;
  return {
    category,
    parent,
    scope: parent
      ? { categorySlug: parent.slug, subcategorySlug: category.slug }
      : { categorySlug: category.slug },
  };
}

export function toBrandScope(brand: Pick<Brand, 'slug'>): CatalogScope {
  return { brandSlugs: [brand.slug] };
}

/**
 * Listing query rendered before hydration: the static HTML has no query string, so filters are
 * the defaults (see `useCatalogFilters`). The prerender cache must use exactly this query.
 */
export function toInitialProductQuery(scope: CatalogScope): ProductQuery {
  return toProductQuery(parseCatalogParams({}), scope, DEFAULT_PAGE_SIZE);
}
