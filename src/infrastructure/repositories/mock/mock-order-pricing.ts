import { AppError } from '@/core/errors/app-error';
import type { CheckoutRequest } from '@/features/checkout/models/checkout.schema';
import type { CouponLineItem } from '@/features/coupons/utils/coupon-validation';
import type { OrderItem } from '@/features/orders/models/order.schema';
import type { ProductRecord, ProductVariant } from '@/features/products/models/product.schema';
import { isInventoryAvailable } from '@/features/products/utils/product-pricing';

export interface PricedLine {
  readonly product: ProductRecord;
  readonly variant: ProductVariant | null;
  readonly item: OrderItem;
}

/**
 * Prices requested items from the catalog, never from the client, and rejects unavailable
 * products or quantities above the stock. Shared by every mock endpoint that registers an order.
 */
export function priceLines(
  requestedItems: CheckoutRequest['items'],
  products: readonly ProductRecord[],
  variants: readonly ProductVariant[],
): PricedLine[] {
  return requestedItems.map((requested, index) => {
    const product = products.find((candidate) => candidate.id === requested.productId);
    if (!product || !product.flags.active) {
      throw new AppError('PRODUCT_UNAVAILABLE', undefined, {
        details: { productId: requested.productId },
      });
    }
    const variant = requested.variantId
      ? (variants.find((candidate) => candidate.id === requested.variantId) ?? null)
      : null;
    if (requested.variantId && !variant) throw new AppError('PRODUCT_UNAVAILABLE');

    const inventory = variant?.inventory ?? product.inventory;
    if (!isInventoryAvailable(inventory) || inventory.availableQuantity < requested.quantity) {
      throw new AppError(
        'INSUFFICIENT_STOCK',
        `Estoque insuficiente para ${product.name}. Disponível: ${inventory.availableQuantity}.`,
        { details: { productId: product.id, variantId: variant?.id ?? null } },
      );
    }

    const unitPriceInCents = variant?.priceInCents ?? product.pricing.priceInCents;
    return {
      product,
      variant,
      item: {
        id: `item_${index + 1}`,
        productId: product.id,
        variantId: variant?.id ?? null,
        sku: variant?.sku ?? product.sku,
        name: product.name,
        variantName: variant?.name ?? null,
        imageUrl: product.images[0]?.url ?? null,
        unitPriceInCents,
        quantity: requested.quantity,
        totalInCents: unitPriceInCents * requested.quantity,
      },
    };
  });
}

export function toCouponLines(lines: readonly PricedLine[]): CouponLineItem[] {
  return lines.map(({ product, item }) => ({
    productId: product.id,
    categoryId: product.categoryId,
    manufacturerId: product.manufacturerId,
    totalInCents: item.totalInCents,
    onSale:
      product.pricing.compareAtPriceInCents !== null &&
      product.pricing.compareAtPriceInCents > item.unitPriceInCents,
  }));
}

export function sumLineTotals(lines: readonly PricedLine[]): number {
  return lines.reduce((total, line) => total + line.item.totalInCents, 0);
}
