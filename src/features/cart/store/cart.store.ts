import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { localPersistStorage, persistKeys } from '@/core/storage/persist-storage';
import { normalizeCouponCode } from '@/features/coupons/utils/coupon-validation';
import { nowIso } from '@/shared/utils/date';

import type { Cart, CartItem, CartShippingSelection, NewCartItem } from '../models/cart.types';
import { buildCartItemId, clampQuantity } from '../utils/cart-pricing';

export type AddToCartResult =
  | { readonly status: 'added'; readonly quantity: number }
  | { readonly status: 'limited'; readonly quantity: number }
  | { readonly status: 'unavailable' };

interface CartState extends Cart {
  readonly isDrawerOpen: boolean;
  addItem(item: NewCartItem, quantity: number): AddToCartResult;
  updateQuantity(itemId: string, quantity: number, availableQuantity?: number): void;
  removeItem(itemId: string): void;
  applyCoupon(code: string): void;
  removeCoupon(): void;
  selectShipping(selection: CartShippingSelection): void;
  clearShipping(): void;
  assignOwner(customerId: string | null): void;
  clear(): void;
  openDrawer(): void;
  closeDrawer(): void;
}

const emptyCart: Cart = { items: [], couponCode: null, shipping: null, ownerCustomerId: null };

/** Any change to the items invalidates the shipping quote, which depends on weight and value. */
function withItems(items: readonly CartItem[]): Pick<Cart, 'items' | 'shipping'> {
  return { items, shipping: null };
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      ...emptyCart,
      isDrawerOpen: false,

      addItem: (newItem, quantity) => {
        if (newItem.maxQuantity <= 0) return { status: 'unavailable' };
        const id = buildCartItemId(newItem.productId, newItem.variantId);
        const existing = get().items.find((item) => item.id === id);
        const requested = (existing?.quantity ?? 0) + quantity;
        const finalQuantity = clampQuantity(requested, newItem.maxQuantity);
        const nextItem: CartItem = {
          ...newItem,
          id,
          quantity: finalQuantity,
          addedAt: existing?.addedAt ?? nowIso(),
        };
        set((state) =>
          withItems(
            existing
              ? state.items.map((item) => (item.id === id ? nextItem : item))
              : [...state.items, nextItem],
          ),
        );
        return finalQuantity < requested
          ? { status: 'limited', quantity: finalQuantity }
          : { status: 'added', quantity: finalQuantity };
      },

      updateQuantity: (itemId, quantity, availableQuantity) =>
        set((state) =>
          withItems(
            state.items.map((item) =>
              item.id === itemId
                ? {
                    ...item,
                    quantity: clampQuantity(quantity, availableQuantity ?? item.maxQuantity),
                  }
                : item,
            ),
          ),
        ),

      removeItem: (itemId) =>
        set((state) => {
          const items = state.items.filter((item) => item.id !== itemId);
          return { ...withItems(items), couponCode: items.length > 0 ? state.couponCode : null };
        }),

      applyCoupon: (code) => set({ couponCode: normalizeCouponCode(code) }),
      removeCoupon: () => set({ couponCode: null }),
      selectShipping: (selection) => set({ shipping: selection }),
      clearShipping: () => set({ shipping: null }),
      assignOwner: (customerId) => set({ ownerCustomerId: customerId }),
      clear: () => set({ ...emptyCart, ownerCustomerId: get().ownerCustomerId }),
      openDrawer: () => set({ isDrawerOpen: true }),
      closeDrawer: () => set({ isDrawerOpen: false }),
    }),
    {
      name: persistKeys.cart,
      storage: localPersistStorage,
      version: 1,
      partialize: ({ items, couponCode, shipping, ownerCustomerId }) => ({
        items,
        couponCode,
        shipping,
        ownerCustomerId,
      }),
    },
  ),
);
