import { router } from 'expo-router';
import { MessageCircle, ShoppingCart, Star } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useDependencies } from '@/core/providers/dependencies-context';
import { useAddToCart } from '@/features/cart/hooks/use-cart';
import { MAX_QUANTITY_PER_ITEM } from '@/features/cart/models/cart.types';
import { useCheckoutHref } from '@/features/checkout/hooks/use-checkout';
import { FavoriteButton } from '@/features/favorites/components/favorite-button';
import { usePriceConditions } from '@/features/store/hooks/use-store';
import { AppText } from '@/shared/components/app-text';
import { Badge } from '@/shared/components/badge';
import { Button } from '@/shared/components/button';
import { Price } from '@/shared/components/price';
import { QuantitySelector } from '@/shared/components/quantity-selector';
import { Chip } from '@/shared/components/selection-controls';
import { colors, spacing } from '@/shared/theme';

import type { Inventory, Product } from '../models/product.schema';
import type { ReviewSummary } from '../models/review.schema';
import { getDefaultVariant, getVariantPrice, isInventoryAvailable } from '../utils/product-pricing';
import { StockAlertForm } from './stock-alert-form';

function availabilityBadge(inventory: Inventory) {
  if (!isInventoryAvailable(inventory)) return <Badge label="Indisponível" tone="neutral" />;
  if (inventory.status === 'low_stock') return <Badge label="Últimas unidades" tone="warning" />;
  return <Badge label="Em estoque" tone="success" />;
}

export function ProductPurchasePanel({
  product,
  reviewSummary,
}: {
  product: Product;
  reviewSummary: ReviewSummary | null;
}) {
  const { capabilities } = useDependencies();
  const conditions = usePriceConditions();
  const addToCart = useAddToCart();
  const checkoutHref = useCheckoutHref();
  const [variantId, setVariantId] = useState(() => getDefaultVariant(product)?.id ?? null);
  const [quantity, setQuantity] = useState(1);
  const variant = product.variants.find((item) => item.id === variantId) ?? null;
  const inventory = variant?.inventory ?? product.inventory;
  const isAvailable = isInventoryAvailable(inventory);
  const maxQuantity = Math.max(1, Math.min(inventory.availableQuantity, MAX_QUANTITY_PER_ITEM));
  const flavors = product.variants.filter((item) => item.attributes.flavor);

  const buy = (goToCheckout: boolean) => {
    const added = addToCart(product, variant, quantity, { openDrawer: !goToCheckout });
    if (added && goToCheckout) router.push(checkoutHref);
  };

  return (
    <View style={styles.panel}>
      <View style={styles.heading}>
        <AppText variant="small" color="textSecondary" uppercase>
          {product.brandName}
        </AppText>
        <AppText variant="heading1" role="heading" aria-level={1} testID="product-name">
          {product.name}
        </AppText>
        <View style={styles.meta}>
          <AppText variant="caption" color="textSecondary">
            SKU {variant?.sku ?? product.sku}
          </AppText>
          {availabilityBadge(inventory)}
          {reviewSummary ? (
            <View
              style={styles.rating}
              accessibilityLabel={`Nota média ${reviewSummary.averageRating} de 5`}
            >
              <Star size={14} color={colors.textPrimary} fill={colors.textPrimary} />
              <AppText variant="caption">
                {reviewSummary.averageRating.toFixed(1)} ({reviewSummary.totalReviews})
              </AppText>
            </View>
          ) : null}
        </View>
      </View>
      <Price
        priceInCents={getVariantPrice(product, variant)}
        compareAtPriceInCents={product.pricing.compareAtPriceInCents}
        conditions={conditions}
        size="lg"
        showPix
      />
      {flavors.length > 0 ? (
        <View style={styles.group} role="radiogroup" aria-label="Sabor">
          <AppText variant="label">Sabor: {variant?.attributes.flavor ?? 'selecione'}</AppText>
          <View style={styles.chips}>
            {flavors.map((item) => (
              <Chip
                key={item.id}
                label={isInventoryAvailable(item.inventory) ? item.name : `${item.name} (esgotado)`}
                isSelected={item.id === variantId}
                testID={`variant-${item.id}`}
                onToggle={() => {
                  setVariantId(item.id);
                  setQuantity(1);
                }}
              />
            ))}
          </View>
        </View>
      ) : null}
      <View style={styles.group}>
        <AppText variant="label">
          Tamanho: {variant?.attributes.size ?? product.specifications.netWeight}
        </AppText>
      </View>
      <View style={styles.group}>
        <AppText variant="label">Quantidade</AppText>
        <QuantitySelector
          value={quantity}
          max={maxQuantity}
          onChange={setQuantity}
          itemLabel={product.name}
          isDisabled={!isAvailable}
        />
      </View>
      <View style={styles.actions}>
        <Button
          label="Comprar agora"
          // "Comprar agora" opens the WhatsApp order while the store sells only there, so it wears
          // its color. With the online checkout back: `capabilities.onlineCheckout ? 'primary' : ...`.
          variant="whatsapp"
          icon={MessageCircle}
          fullWidth
          disabled={!isAvailable}
          onPress={() => buy(true)}
          testID="buy-now"
        />
        <Button
          label={isAvailable ? 'Adicionar ao carrinho' : 'Indisponível'}
          icon={ShoppingCart}
          variant="secondary"
          fullWidth
          disabled={!isAvailable}
          onPress={() => buy(false)}
          testID="add-to-cart"
        />
        {!isAvailable && capabilities.stockAlerts ? (
          // Keyed by variant: switching flavor starts a fresh request.
          <StockAlertForm
            key={variantId ?? product.id}
            productId={product.id}
            variantId={variantId}
          />
        ) : null}
        <View style={styles.favorite}>
          <FavoriteButton productId={product.id} productName={product.name} />
          <AppText variant="small">Favoritar</AppText>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { gap: spacing.lg },
  heading: { gap: spacing.xs },
  meta: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.md },
  rating: { flexDirection: 'row', alignItems: 'center', gap: spacing.xxs },
  group: { gap: spacing.sm },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  actions: { gap: spacing.sm },
  favorite: { flexDirection: 'row', alignItems: 'center' },
});
