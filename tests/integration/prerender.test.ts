import {
  hashKey,
  hydrate,
  QueryClient,
  type DehydratedState,
  type QueryKey,
} from '@tanstack/react-query';

import { queryKeys } from '@/core/api/query-keys';
import type { PrerenderLoader } from '@/core/prerender/prerender-loader';
import { markPrerenderedStateStale } from '@/core/prerender/stale-snapshot';
import {
  allProductsLoader,
  brandLoader,
  categoryLoader,
  listBrandParams,
  listCategoryParams,
  offersLoader,
} from '@/features/catalog/screens/catalog-prerender';
import {
  allProductsScope,
  offersScope,
  toInitialProductQuery,
} from '@/features/catalog/utils/catalog-scope';
import { homeLoader } from '@/features/home/screens/home-prerender';
import {
  listProductParams,
  productDetailLoader,
} from '@/features/products/screens/product-detail-prerender';
import {
  institutionalPageLoader,
  listInstitutionalPageParams,
  storefrontShellLoader,
  supportPageLoader,
} from '@/features/store/screens/storefront-prerender';
import { loadSeed } from '@/mocks/seeds';

const shellKeys: readonly QueryKey[] = [
  queryKeys.storeSettings,
  queryKeys.navigation,
  queryKeys.categories,
];

async function runLoader(
  loader: PrerenderLoader,
  params: Record<string, string> = {},
): Promise<DehydratedState> {
  return loader(undefined, params);
}

function hashesOf(state: DehydratedState): string[] {
  return state.queries.map((query) => query.queryHash).sort();
}

function expectHashes(state: DehydratedState, keys: readonly QueryKey[]): void {
  expect(hashesOf(state)).toEqual(keys.map((key) => hashKey(key)).sort());
}

/** Expo writes loader data as JSON into the HTML; anything that does not survive it breaks hydration. */
function expectJsonSafe(state: DehydratedState): void {
  expect(JSON.parse(JSON.stringify(state))).toEqual(state);
}

describe('prerender loaders (mock data source)', () => {
  it('lists every active product, category, brand and institutional page once', async () => {
    const activeProducts = loadSeed('products').filter((product) => product.flags.active);
    const [products, categories, brands, pages] = await Promise.all([
      listProductParams(),
      listCategoryParams(),
      listBrandParams(),
      listInstitutionalPageParams(),
    ]);

    expect(products.map((param) => param.slug).sort()).toEqual(
      activeProducts.map((product) => product.slug).sort(),
    );
    for (const params of [categories, brands, pages]) {
      expect(params.length).toBeGreaterThan(0);
      expect(new Set(params.map((param) => param.slug)).size).toBe(params.length);
    }
  });

  it('prefetches a product page with the keys its hooks read', async () => {
    const [firstProduct] = await listProductParams();
    const slug = firstProduct?.slug ?? '';
    const state = await runLoader(productDetailLoader, { slug });
    const product = state.queries.find(
      (query) => query.queryHash === hashKey(queryKeys.products.detail(slug)),
    )?.state.data as { id: string } | undefined;

    expect(product).toBeDefined();
    expectHashes(state, [
      ...shellKeys,
      queryKeys.products.detail(slug),
      queryKeys.products.reviews(product?.id ?? ''),
      queryKeys.products.related(product?.id ?? ''),
      queryKeys.faq,
    ]);
    expectJsonSafe(state);
  });

  it('prefetches only the shell for the dynamic template', async () => {
    const state = await runLoader(productDetailLoader, { slug: '[slug]' });

    expectHashes(state, shellKeys);
  });

  it('prefetches listings with the query the catalog renders before hydration', async () => {
    const [allProducts, offers] = await Promise.all([
      runLoader(allProductsLoader),
      runLoader(offersLoader),
    ]);

    expectHashes(allProducts, [
      ...shellKeys,
      queryKeys.products.list(toInitialProductQuery(allProductsScope)),
    ]);
    expectHashes(offers, [
      ...shellKeys,
      queryKeys.products.list(toInitialProductQuery(offersScope)),
    ]);
    expectJsonSafe(allProducts);
  });

  it('prefetches category, brand, institutional, support, home and shell-only pages', async () => {
    const [[category], [brand], [page]] = await Promise.all([
      listCategoryParams(),
      listBrandParams(),
      listInstitutionalPageParams(),
    ]);
    const states = await Promise.all([
      runLoader(categoryLoader, { slug: category?.slug ?? '' }),
      runLoader(brandLoader, { slug: brand?.slug ?? '' }),
      runLoader(institutionalPageLoader, { slug: page?.slug ?? '' }),
      runLoader(supportPageLoader),
      runLoader(homeLoader),
      runLoader(storefrontShellLoader),
    ]);

    expect(hashesOf(states[2])).toContain(hashKey(queryKeys.institutionalPage(page?.slug ?? '')));
    expect(hashesOf(states[3])).toContain(hashKey(queryKeys.faq));
    expect(hashesOf(states[4])).toContain(hashKey(queryKeys.home));
    expectHashes(states[5], shellKeys);
    for (const state of states) {
      expect(state.queries.every((query) => query.state.status === 'success')).toBe(true);
      expectJsonSafe(state);
    }
  });

  it('fails the build for a slug that does not exist', async () => {
    await expect(runLoader(categoryLoader, { slug: 'categoria-inexistente' })).rejects.toThrow(
      'does not exist',
    );
    await expect(runLoader(productDetailLoader, { slug: 'produto-inexistente' })).rejects.toThrow();
  });
});

describe('prerendered state on the client', () => {
  it('keeps the data but forces a refetch, however recent the build is', async () => {
    const state = await runLoader(storefrontShellLoader);
    const client = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity } } });

    hydrate(client, markPrerenderedStateStale(state));
    const query = client.getQueryCache().find({ queryKey: queryKeys.storeSettings });

    expect(query?.state.data).toBeDefined();
    expect(query?.isStaleByTime(Infinity)).toBe(true);
    client.clear();
  });
});
