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

  const normalized = reference.replace(/^\/+/, '');
  const bundled = bundledAssets[normalized];
  if (bundled !== undefined) return bundled;

  if (env.assetsBaseUrl) {
    return { uri: `${env.assetsBaseUrl.replace(/\/+$/, '')}/${normalized}` };
  }
  return null;
}
