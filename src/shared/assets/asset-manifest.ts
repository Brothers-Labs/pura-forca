/**
 * Local images bundled with the app, keyed by the same relative path used in the data
 * (e.g. "products/dux/whey-protein-concentrado-dux-900g.webp"). Metro requires static
 * `require` calls, so each official photo must be registered here once it is supplied.
 * See docs/DESIGN_SYSTEM.md › "Como substituir imagens".
 */
export const bundledAssets: Readonly<Record<string, number>> = {
  'brand/pura-forca-logo.webp': require('../../../assets/brand/pura-forca-logo.webp'),
};

export const brandAssets = {
  logo: 'brand/pura-forca-logo.webp',
  /** Width / height of the cropped original logo file. */
  logoAspectRatio: 1212 / 423,
} as const;
