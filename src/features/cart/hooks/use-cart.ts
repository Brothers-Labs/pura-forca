import { useQuery } from '@tanstack/react-query';
import { useCallback, useMemo } from 'react';
import { useShallow } from 'zustand/react/shallow';

import { queryKeys } from '@/core/api/query-keys';
import { useDependencies } from '@/core/providers/dependencies-context';
import type { SalesChannel } from '@/features/coupons/models/coupon.schema';
import type { Product, ProductVariant } from '@/features/products/models/product.schema';
import { getVariantPrice } from '@/features/products/utils/product-pricing';
import { toast } from '@/shared/components/toast';

import type { NewCartItem } from '../models/cart.types';
import { useCartStore } from '../store/cart.store';
import { calculateCartTotals } from '../utils/cart-pricing';

/** Stable signature so coupon validation refetches only when the cart content changes. */
function buildItemsSignature(
  items: readonly { id: string; quantity: number; unitPriceInCents: number }[],
) {
  return items.map((item) => `${item.id}x${item.quantity}@${item.unitPriceInCents}`).join('|');
}

/** The coupon is validated for the channel the purchase goes through (site or WhatsApp). */
export function useCouponValidation(channel: SalesChannel) {
  const { coupons, capabilities } = useDependencies();
  const { items, couponCode } = useCartStore(
    useShallow((state) => ({ items: state.items, couponCode: state.couponCode })),
  );
  const signature = buildItemsSignature(items);

  return useQuery({
    queryKey: queryKeys.coupon(couponCode ?? '', signature, channel),
    queryFn: () => coupons.validate(couponCode ?? '', items, channel),
    enabled: capabilities.coupons && Boolean(couponCode) && items.length > 0,
    staleTime: 0,
  });
}

interface CartSummaryOptions {
  readonly paymentDiscountPercentage?: number;
  readonly channel?: SalesChannel;
}

/** Cart state plus totals derived from the validated coupon and selected shipping. */
export function useCartSummary({
  paymentDiscountPercentage = 0,
  channel = 'site',
}: CartSummaryOptions = {}) {
  const cart = useCartStore(
    useShallow((state) => ({
      items: state.items,
      couponCode: state.couponCode,
      shipping: state.shipping,
    })),
  );
  const couponQuery = useCouponValidation(channel);
  const couponValidation = cart.couponCode ? (couponQuery.data ?? null) : null;

  const totals = useMemo(
    () =>
      calculateCartTotals(cart.items, {
        couponValidation,
        shippingPriceInCents: cart.shipping?.option.priceInCents ?? null,
        paymentDiscountPercentage,
      }),
    [cart.items, cart.shipping, couponValidation, paymentDiscountPercentage],
  );

  return {
    ...cart,
    totals,
    couponValidation,
    isValidatingCoupon: couponQuery.isFetching,
  };
}

export function toNewCartItem(product: Product, variant: ProductVariant | null): NewCartItem {
  const inventory = variant?.inventory ?? product.inventory;
  return {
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
    unitPriceInCents: getVariantPrice(product, variant),
    compareAtPriceInCents: product.pricing.compareAtPriceInCents,
    maxQuantity: inventory.status === 'out_of_stock' ? 0 : inventory.availableQuantity,
  };
}

export function useAddToCart() {
  const addItem = useCartStore((state) => state.addItem);
  const openDrawer = useCartStore((state) => state.openDrawer);

  return useCallback(
    (
      product: Product,
      variant: ProductVariant | null,
      quantity = 1,
      options = { openDrawer: true },
    ) => {
      const result = addItem(toNewCartItem(product, variant), quantity);
      if (result.status === 'unavailable') {
        toast.error('Produto indisponível no momento.');
        return false;
      }
      if (result.status === 'limited') {
        toast.info(`Quantidade ajustada para ${result.quantity} conforme o estoque disponível.`);
      } else {
        toast.success('Produto adicionado ao carrinho.');
      }
      if (options.openDrawer) openDrawer();
      return true;
    },
    [addItem, openDrawer],
  );
}
