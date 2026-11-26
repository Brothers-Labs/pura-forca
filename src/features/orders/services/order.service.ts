import { z } from 'zod';

import type { NewCartItem } from '@/features/cart/models/cart.types';
import type { Product } from '@/features/products/models/product.schema';
import type { ProductRepository } from '@/features/products/repositories/product.repository';
import { isInventoryAvailable } from '@/features/products/utils/product-pricing';
import { parseOrThrow } from '@/shared/utils/validation';

import type { Order, OrderStatus } from '../models/order.schema';
import type { OrderRepository } from '../repositories/order.repository';

export const orderTrackingSchema = z.object({
  orderNumber: z.string().trim().min(4, 'Informe o número do pedido.'),
  email: z.email('Informe o e-mail usado na compra.'),
});

export interface ReorderLine {
  readonly item: NewCartItem;
  readonly quantity: number;
}

export interface ReorderPlan {
  readonly available: readonly ReorderLine[];
  readonly unavailableNames: readonly string[];
}

/** Ordered timeline used by the status tracker; cancelled/refunded are terminal branches. */
export const orderProgressSteps: readonly OrderStatus[] = [
  'awaiting_payment',
  'payment_approved',
  'in_separation',
  'shipped',
  'delivered',
];

export interface OrderService {
  listMine(): Promise<readonly Order[]>;
  getById(orderId: string): Promise<Order>;
  track(input: unknown): Promise<Order>;
  planReorder(order: Order): Promise<ReorderPlan>;
}

function toReorderLine(order: Order, product: Product, itemIndex: number): ReorderLine | null {
  const orderItem = order.items[itemIndex];
  if (!orderItem) return null;
  const variant =
    product.variants.find((candidate) => candidate.id === orderItem.variantId) ?? null;
  const inventory = variant?.inventory ?? product.inventory;
  if (!product.flags.active || !isInventoryAvailable(inventory)) return null;
  return {
    quantity: orderItem.quantity,
    item: {
      productId: product.id,
      variantId: variant?.id ?? null,
      slug: product.slug,
      sku: variant?.sku ?? product.sku,
      name: product.name,
      variantName: variant?.name ?? null,
      brandName: product.brandName,
      imageUrl: product.images[0]?.url ?? null,
      categoryId: product.categoryId,
      manufacturerId: product.manufacturerId,
      unitPriceInCents: variant?.priceInCents ?? product.pricing.priceInCents,
      compareAtPriceInCents: product.pricing.compareAtPriceInCents,
      maxQuantity: inventory.availableQuantity,
    },
  };
}

export function createOrderService(
  orderRepository: OrderRepository,
  productRepository: ProductRepository,
): OrderService {
  return {
    listMine: () => orderRepository.listMine(),
    getById: (orderId) => orderRepository.getById(orderId),
    track: async (input) => {
      const { orderNumber, email } = parseOrThrow(orderTrackingSchema, input);
      return orderRepository.findForTracking(orderNumber, email);
    },
    /** Re-prices with the current catalog: reorders never reuse historical prices. */
    planReorder: async (order) => {
      const productIds = [...new Set(order.items.map((item) => item.productId))];
      const { data: products } = await productRepository.list({
        ids: productIds,
        pageSize: Math.max(1, productIds.length),
      });
      const available: ReorderLine[] = [];
      const unavailableNames: string[] = [];
      order.items.forEach((orderItem, index) => {
        const product = products.find((candidate) => candidate.id === orderItem.productId);
        const line = product ? toReorderLine(order, product, index) : null;
        if (line) available.push(line);
        else unavailableNames.push(orderItem.name);
      });
      return { available, unavailableNames };
    },
  };
}
