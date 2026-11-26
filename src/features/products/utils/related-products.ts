import type { Product } from '../models/product.schema';
import { isProductPurchasable } from './product-pricing';

/** Same category first, then same brand; best sellers first; only purchasable items. */
export function selectRelatedProducts(
  products: readonly Product[],
  productId: string,
  limit: number,
): Product[] {
  const reference = products.find((item) => item.id === productId);
  if (!reference) return [];
  return products
    .filter(
      (item) =>
        item.id !== productId &&
        item.flags.active &&
        isProductPurchasable(item) &&
        (item.categoryId === reference.categoryId || item.brandId === reference.brandId),
    )
    .sort(
      (a, b) =>
        Number(b.categoryId === reference.categoryId) - Number(a.categoryId === reference.categoryId) ||
        b.salesCount - a.salesCount,
    )
    .slice(0, limit);
}
