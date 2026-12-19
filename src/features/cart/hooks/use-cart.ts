import { useQuery } from '@tanstack/react-query';
import { useCallback, useMemo } from 'react';
import { useShallow } from 'zustand/react/shallow';

import { queryKeys } from '@/core/api/query-keys';
import { useDependencies } from '@/core/providers/dependencies-context';
import { useAuthStore } from '@/features/auth/store/auth.store';
import type { SalesChannel } from '@/features/coupons/models/coupon.schema';
import type { Product, ProductVariant } from '@/features/products/models/product.schema';
import { getVariantPrice } from '@/features/products/utils/product-pricing';
import { toast } from '@/shared/components/toast';

import type { NewCartItem } from '../models/cart.types';
import { useCartStore } from '../store/cart.store';
import { calculateCartTotals } from '../utils/cart-pricing';

const EMPTY_TOTALS = {
  itemsCount: 0,
  subtotalInCents: 0,
  discountInCents: 0,
  shippingInCents: 0,
  paymentDiscountInCents: 0,
  totalInCents: 0,
};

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

/**
 * The cart leads only to the WhatsApp order while the online checkout is paused, so its totals and
 * coupon are validated for that channel. Return it to 'site' when the online checkout comes back.
 */
export const CART_SALES_CHANNEL: SalesChannel = 'whatsapp';

interface CartSummaryOptions {
  readonly paymentDiscountPercentage?: number;
  readonly channel?: SalesChannel;
}

/** Cart state plus totals derived from the validated coupon and selected shipping. */
export function useCartSummary({
  paymentDiscountPercentage = 0,
  channel = 'site',
}: CartSummaryOptions = {}) {
  const { cartQuotes } = useDependencies();
  const customerId = useAuthStore((state) => state.session?.user.id ?? null);
  const cart = useCartStore(
    useShallow((state) => ({
      items: state.items,
      couponCode: state.couponCode,
      shipping: state.shipping,
    })),
  );
  const couponQuery = useCouponValidation(channel);
  const couponValidation = cart.couponCode ? (couponQuery.data ?? null) : null;
  const selections = cart.items.map(({ productId, variantId, quantity }) => ({
    productId,
    variantId,
    quantity,
  }));
  const quote = useQuery({
    queryKey: ['cart', 'supabase-quote', customerId, selections, cart.couponCode],
    queryFn: () => {
      if (!cartQuotes) throw new Error('A cotação do carrinho está indisponível.');
      return cartQuotes.quote({ items: selections, couponCode: cart.couponCode });
    },
    enabled: Boolean(cartQuotes) && selections.length > 0,
    staleTime: 0,
    retry: false,
  });

  const totals = useMemo(
    () =>
      cartQuotes
        ? EMPTY_TOTALS
        : calculateCartTotals(cart.items, {
            couponValidation,
            shippingPriceInCents: cart.shipping?.option.priceInCents ?? null,
            paymentDiscountPercentage,
          }),
    [cart.items, cart.shipping, couponValidation, paymentDiscountPercentage, cartQuotes],
  );

  return {
    ...cart,
    shipping: cartQuotes ? null : cart.shipping,
    items: cartQuotes ? (quote.error ? [] : (quote.data?.items ?? [])) : cart.items,
    totals: cartQuotes
      ? quote.error
        ? EMPTY_TOTALS
        : (quote.data?.totals ?? EMPTY_TOTALS)
      : totals,
    couponValidation: cartQuotes
      ? quote.error
        ? null
        : (quote.data?.couponValidation ?? null)
      : couponValidation,
    isValidatingCoupon: cartQuotes ? quote.isFetching : couponQuery.isFetching,
    isLoadingQuote: Boolean(cartQuotes) && selections.length > 0 && quote.isPending,
    quoteError: cartQuotes && selections.length > 0 ? quote.error : null,
    retryQuote: () => {
      void quote.refetch();
    },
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
