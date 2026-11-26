import { env } from '@/core/config/env';

const ABSOLUTE_URL_PATTERN = /^https?:\/\//i;

/** Absolute public URL for a site path, e.g. "/produto/creatina". Absolute URLs pass through. */
export function buildSiteUrl(path: string): string {
  if (ABSOLUTE_URL_PATTERN.test(path)) return path;
  const base = env.siteUrl.replace(/\/+$/, '');
  return `${base}${path.startsWith('/') ? path : `/${path}`}`;
}
