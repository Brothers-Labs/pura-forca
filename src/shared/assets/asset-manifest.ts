import { productImageAssets } from './product-asset-manifest';

/**
 * Local images bundled with the app, keyed by the same relative path used in the data
 * (e.g. "products/essential-nutrition/crealift-creatina-creapure-300g-1.webp"). Metro requires
 * static `require` calls, so each official photo must be registered once it is supplied; product
 * photos live in product-asset-manifest.ts. See docs/DESIGN_SYSTEM.md › "Como substituir imagens".
 */
export const bundledAssets: Readonly<Record<string, number>> = {
  'brand/pura-forca-logo.webp': require('../../../assets/brand/pura-forca-logo.webp'),
  ...productImageAssets,
};

export const brandAssets = {
  logo: 'brand/pura-forca-logo.webp',
  /** Width / height of the cropped original logo file. */
  logoAspectRatio: 1212 / 423,
} as const;
