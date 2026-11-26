import { resolvePublicImageUrl } from '@/shared/assets/asset-resolver';
import { toDecimalString } from '@/shared/utils/money';
import { buildSiteUrl } from '@/shared/utils/site-url';
import type { ItemAvailability, ProductSchema } from '@/shared/utils/structured-data';

import type { Product } from '../models/product.schema';
import { isProductPurchasable } from './product-pricing';

export function buildProductPath(product: Pick<Product, 'slug'>): string {
  return `/produto/${product.slug}`;
}

/** Public image URLs in gallery order; empty until the photos are published on a CDN. */
export function listProductImageUrls(product: Pick<Product, 'images'>): string[] {
  return [...product.images]
    .sort((a, b) => a.position - b.position)
    .flatMap((image) => resolvePublicImageUrl(image.url) ?? []);
}

function toAvailability(product: Product): ItemAvailability {
  if (isProductPurchasable(product)) return 'https://schema.org/InStock';
  return product.inventory.status === 'preorder'
    ? 'https://schema.org/PreOrder'
    : 'https://schema.org/OutOfStock';
}

/**
 * Product + Offer. Reviews are omitted (no verified ratings yet), and so are `gtin` and
 * `priceValidUntil`: the catalog contract carries neither, and inventing them would misstate
 * the offer. See docs/SEO.md.
 */
export function buildProductStructuredData(product: Product, sellerName: string): ProductSchema {
  const url = buildSiteUrl(buildProductPath(product));
  const images = listProductImageUrls(product);
  return {
    '@type': 'Product',
    name: product.name,
    sku: product.sku,
    description: product.shortDescription,
    url,
    ...(images.length > 0 ? { image: images } : {}),
    category: product.categoryName,
    brand: { '@type': 'Brand', name: product.brandName },
    offers: {
      '@type': 'Offer',
      url,
      priceCurrency: product.pricing.currency,
      price: toDecimalString(product.pricing.priceInCents),
      availability: toAvailability(product),
      itemCondition: 'https://schema.org/NewCondition',
      seller: { '@type': 'Organization', name: sellerName },
    },
  };
}
