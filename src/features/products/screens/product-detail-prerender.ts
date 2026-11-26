import { getStorefrontServices, readRouteParam } from '@/core/prerender/prerender-loader';
import { storeQueries } from '@/features/store/hooks/use-store';
import { createStorefrontLoader } from '@/features/store/screens/storefront-prerender';

import { productQueries } from '../hooks/use-products';
import type { ProductService } from '../services/product.service';

/** Largest page the product query contract accepts. */
const LISTING_PAGE_SIZE = 60;

export const productDetailLoader = createStorefrontLoader(
  async ({ queryClient, services, params }) => {
    const slug = readRouteParam(params, 'slug');
    if (!slug) return;
    const product = await queryClient.fetchQuery(productQueries.detail(services.products, slug));
    return Promise.all([
      queryClient.fetchQuery(productQueries.reviews(services.products, product.id)),
      queryClient.fetchQuery(productQueries.related(services.products, product.id)),
      queryClient.fetchQuery(storeQueries.faq(services.store)),
    ]);
  },
);

export async function listActiveProductSlugs(products: ProductService): Promise<string[]> {
  const firstPage = await products.list({ page: 1, pageSize: LISTING_PAGE_SIZE });
  const remainingPages = await Promise.all(
    Array.from({ length: Math.max(0, firstPage.pagination.totalPages - 1) }, (_, index) =>
      products.list({ page: index + 2, pageSize: LISTING_PAGE_SIZE }),
    ),
  );
  return [firstPage, ...remainingPages].flatMap((result) =>
    result.data.map((product) => product.slug),
  );
}

export async function listProductParams(): Promise<{ slug: string }[]> {
  const slugs = await listActiveProductSlugs(getStorefrontServices().products);
  return slugs.map((slug) => ({ slug }));
}
