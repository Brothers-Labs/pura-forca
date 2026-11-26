import {
  createPrerenderLoader,
  getStorefrontServices,
  readRouteParam,
  type PrefetchContext,
  type PrefetchPage,
  type PrerenderLoader,
} from '@/core/prerender/prerender-loader';
import { catalogQueries } from '@/features/catalog/hooks/use-catalog';

import { storeQueries } from '../hooks/use-store';

/** Data every storefront page renders around its content: footer, menus and price conditions. */
function prefetchStoreShell({ queryClient, services }: PrefetchContext): Promise<unknown> {
  return Promise.all([
    queryClient.fetchQuery(storeQueries.settings(services.store)),
    queryClient.fetchQuery(storeQueries.navigation(services.store)),
    queryClient.fetchQuery(catalogQueries.categoryTree(services.catalog)),
  ]);
}

/** Route loader for an indexable storefront page: the shared shell plus the page's own data. */
export function createStorefrontLoader(prefetchPage?: PrefetchPage): PrerenderLoader {
  return createPrerenderLoader((context) =>
    Promise.all([prefetchStoreShell(context), prefetchPage?.(context)]),
  );
}

/** Pages whose content is static and only need the shell prerendered. */
export const storefrontShellLoader = createStorefrontLoader();

export const supportPageLoader = createStorefrontLoader(({ queryClient, services }) =>
  queryClient.fetchQuery(storeQueries.faq(services.store)),
);

export const institutionalPageLoader = createStorefrontLoader(
  async ({ queryClient, services, params }) => {
    const slug = readRouteParam(params, 'slug');
    if (!slug) return;
    return queryClient.fetchQuery(storeQueries.institutionalPage(services.store, slug));
  },
);

export async function listInstitutionalPageParams(): Promise<{ slug: string }[]> {
  const slugs = await getStorefrontServices().store.listInstitutionalPageSlugs();
  return slugs.map((slug) => ({ slug }));
}
