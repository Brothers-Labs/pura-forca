import type { Inventory, Product, ProductVariant } from '../models/product.schema';

export function isProductOnSale(product: Pick<Product, 'pricing'>): boolean {
  const { compareAtPriceInCents, priceInCents } = product.pricing;
  return compareAtPriceInCents !== null && compareAtPriceInCents > priceInCents;
}

export function getDiscountPercentage(product: Pick<Product, 'pricing'>): number {
  const { compareAtPriceInCents, priceInCents } = product.pricing;
  if (!compareAtPriceInCents || compareAtPriceInCents <= priceInCents) return 0;
  return Math.round(((compareAtPriceInCents - priceInCents) / compareAtPriceInCents) * 100);
}

export function getVariantPrice(product: Product, variant: ProductVariant | null): number {
  return variant?.priceInCents ?? product.pricing.priceInCents;
}

export function isInventoryAvailable(inventory: Inventory): boolean {
  return inventory.status !== 'out_of_stock' && inventory.availableQuantity > 0;
}

/** A product with variants is purchasable when at least one variant is in stock. */
export function isProductPurchasable(product: Product): boolean {
  if (product.variants.length > 0) {
    return product.variants.some((variant) => isInventoryAvailable(variant.inventory));
  }
  return isInventoryAvailable(product.inventory);
}

export function getDefaultVariant(product: Product): ProductVariant | null {
  return (
    product.variants.find((variant) => isInventoryAvailable(variant.inventory)) ??
    product.variants[0] ??
    null
  );
}
