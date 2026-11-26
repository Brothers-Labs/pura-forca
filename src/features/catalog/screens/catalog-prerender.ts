import {
  getStorefrontServices,
  readRouteParam,
  type PrefetchContext,
} from '@/core/prerender/prerender-loader';
import { productQueries } from '@/features/products/hooks/use-products';
import { createStorefrontLoader } from '@/features/store/screens/storefront-prerender';

import { catalogQueries } from '../hooks/use-catalog';
import {
  allProductsScope,
  offersScope,
  resolveCategoryPage,
  toBrandScope,
  toInitialProductQuery,
  type CatalogScope,
} from '../utils/catalog-scope';

function prefetchListing(
  { queryClient, services }: PrefetchContext,
  scope: CatalogScope,
): Promise<unknown> {
  return queryClient.fetchQuery(
    productQueries.list(services.products, toInitialProductQuery(scope)),
  );
}

export const allProductsLoader = createStorefrontLoader((context) =>
  prefetchListing(context, allProductsScope),
);

export const offersLoader = createStorefrontLoader((context) =>
  prefetchListing(context, offersScope),
);

export const categoryLoader = createStorefrontLoader(async (context) => {
  const slug = readRouteParam(context.params, 'slug');
  if (!slug) return;
  const tree = await context.queryClient.fetchQuery(
    catalogQueries.categoryTree(context.services.catalog),
  );
  const page = resolveCategoryPage(tree, slug);
  if (!page) throw new Error(`Category "${slug}" does not exist while prerendering.`);
  return prefetchListing(context, page.scope);
});

export const brandLoader = createStorefrontLoader(async (context) => {
  const slug = readRouteParam(context.params, 'slug');
  if (!slug) return;
  const brands = await context.queryClient.fetchQuery(
    catalogQueries.brands(context.services.catalog),
  );
  const brand = brands.find((item) => item.slug === slug);
  if (!brand) throw new Error(`Brand "${slug}" does not exist while prerendering.`);
  return prefetchListing(context, toBrandScope(brand));
});

export async function listCategoryParams(): Promise<{ slug: string }[]> {
  const tree = await getStorefrontServices().catalog.getCategoryTree();
  return tree.all.map((category) => ({ slug: category.slug }));
}

export async function listBrandParams(): Promise<{ slug: string }[]> {
  const brands = await getStorefrontServices().catalog.listBrands();
  return brands.map((brand) => ({ slug: brand.slug }));
}
