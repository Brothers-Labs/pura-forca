import { dehydrate, type DehydratedState, type QueryClient } from '@tanstack/react-query';
import { createStaticLoader, type LoaderFunction } from 'expo-router/server';

import { createQueryClient } from '@/core/api/query-client';
import { env } from '@/core/config/env';
import { createStorefrontServices, type StorefrontServices } from '@/core/providers/dependencies';

export type RouteParams = Readonly<Record<string, string | string[]>>;

export interface PrefetchContext {
  readonly queryClient: QueryClient;
  readonly services: StorefrontServices;
  readonly params: RouteParams;
}

export type PrefetchPage = (context: PrefetchContext) => Promise<unknown>;

export type PrerenderLoader = LoaderFunction<DehydratedState>;

let storefrontServices: StorefrontServices | null = null;

/** One composition per build process: every prerendered page reads the same data source. */
export function getStorefrontServices(): StorefrontServices {
  storefrontServices ??= createStorefrontServices(env);
  return storefrontServices;
}

/**
 * Build-time loader that runs the page queries through the services and returns the dehydrated
 * cache. Queries use `fetchQuery`, so a data failure fails the build instead of shipping an
 * empty page.
 */
export function createPrerenderLoader(prefetchPage: PrefetchPage): PrerenderLoader {
  return createStaticLoader(async (params) => {
    const queryClient = createQueryClient();
    try {
      await prefetchPage({ queryClient, services: getStorefrontServices(), params });
      return dehydrate(queryClient);
    } finally {
      queryClient.clear();
    }
  });
}

const TEMPLATE_PARAM_PATTERN = /^\[.+\]$/;

/**
 * Returns the route parameter, or null while exporting the dynamic template itself (the param is
 * then the literal placeholder, e.g. "[slug]"). The template is served for pages created after the
 * build, so its loader prefetches only the shared shell.
 */
export function readRouteParam(params: RouteParams, name: string): string | null {
  const value = params[name];
  if (typeof value !== 'string' || value.length === 0) {
    throw new Error(`Missing route parameter "${name}" while prerendering.`);
  }
  return TEMPLATE_PARAM_PATTERN.test(value) ? null : value;
}
