import type { Href } from 'expo-router';

import type { BannerAction } from '../models/home.schema';

/** Translates data-driven banner actions into internal routes; unsafe targets fall back home. */
export function resolveBannerHref(action: BannerAction): Href {
  const target = encodeURIComponent(action.target);
  switch (action.type) {
    case 'category':
      return `/categorias/${target}`;
    case 'product':
      return `/produto/${target}`;
    case 'brand':
      return `/marcas/${target}`;
    case 'search':
      return { pathname: '/busca', params: { q: action.target } };
    case 'offers':
      return '/ofertas';
    case 'internal':
      // Only same-site relative paths are allowed, preventing open redirects from data.
      return /^\/(?!\/)[\w\-/?=&%.]*$/.test(action.target) ? (action.target as Href) : '/';
  }
}
