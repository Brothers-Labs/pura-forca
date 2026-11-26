import type { ImageSource } from 'expo-image';

import { env } from '@/core/config/env';

import { bundledAssets } from './asset-manifest';

const ABSOLUTE_URL_PATTERN = /^https?:\/\//i;

/**
 * Resolves image references stored in data (JSON or API) into renderable sources.
 * Order: absolute URL → bundled local asset → configured CDN base → null (placeholder).
 * Components never hardcode images, so swapping photos needs only data changes.
 */
export function resolveImageSource(
  reference: string | null | undefined,
): ImageSource | number | null {
  if (!reference) return null;
  if (ABSOLUTE_URL_PATTERN.test(reference)) return { uri: reference };

  const bundled = bundledAssets[normalizeReference(reference)];
  if (bundled !== undefined) return bundled;

  const cdnUrl = toCdnUrl(reference);
  return cdnUrl ? { uri: cdnUrl } : null;
}

/**
 * Absolute URL that crawlers and social previews can fetch (og:image, structured data).
 * Bundled assets have no stable public URL, so they resolve to null.
 */
export function resolvePublicImageUrl(reference: string | null | undefined): string | null {
  if (!reference) return null;
  if (ABSOLUTE_URL_PATTERN.test(reference)) return reference;
  return toCdnUrl(reference);
}

function normalizeReference(reference: string): string {
  return reference.replace(/^\/+/, '');
}

function toCdnUrl(reference: string): string | null {
  if (!env.assetsBaseUrl) return null;
  return `${env.assetsBaseUrl.replace(/\/+$/, '')}/${normalizeReference(reference)}`;
}
