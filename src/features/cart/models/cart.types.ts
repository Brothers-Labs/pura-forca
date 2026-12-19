import type { ShippingOption } from '@/features/shipping/models/shipping.schema';

/** Snapshot taken when the item is added; the backend re-prices it at checkout. */
export interface CartItem {
  readonly id: string;
  readonly productId: string;
  readonly variantId: string | null;
  readonly slug: string;
  readonly sku: string;
  readonly name: string;
  readonly variantName: string | null;
  readonly brandName: string;
  readonly imageUrl: string | null;
  readonly categoryId: string;
  readonly manufacturerId: string;
  readonly unitPriceInCents: number;
  /** Authoritative line total supplied by the server quote; absent only in local demo mode. */
  readonly lineTotalInCents?: number;
  readonly compareAtPriceInCents: number | null;
  readonly quantity: number;
  readonly maxQuantity: number;
  readonly addedAt: string;
}

export type NewCartItem = Omit<CartItem, 'id' | 'addedAt' | 'quantity'>;

export interface CartShippingSelection {
  readonly postalCode: string;
  readonly option: ShippingOption;
}

export interface Cart {
  readonly items: readonly CartItem[];
  readonly couponCode: string | null;
  readonly shipping: CartShippingSelection | null;
  /** Set after login so the backend can merge guest and account carts. */
  readonly ownerCustomerId: string | null;
}

export interface CartTotals {
  readonly itemsCount: number;
  readonly subtotalInCents: number;
  readonly discountInCents: number;
  readonly shippingInCents: number;
  readonly paymentDiscountInCents: number;
  readonly totalInCents: number;
}

export const MAX_QUANTITY_PER_ITEM = 10;
