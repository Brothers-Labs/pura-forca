import { Link, router } from 'expo-router';
import { ShoppingCart } from 'lucide-react-native';
import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import { useAddToCart } from '@/features/cart/hooks/use-cart';
import { FavoriteButton } from '@/features/favorites/components/favorite-button';
import { usePriceConditions } from '@/features/store/hooks/use-store';
import { AppText } from '@/shared/components/app-text';
import { Badge } from '@/shared/components/badge';
import { Button } from '@/shared/components/button';
import { Price } from '@/shared/components/price';
import { SmartImage } from '@/shared/components/smart-image';
import { Skeleton } from '@/shared/components/state-views';
import { useInteractionState } from '@/shared/hooks/use-interaction-state';
import { colors, radius, spacing } from '@/shared/theme';

import type { Product } from '../models/product.schema';
import {
  getDiscountPercentage,
  isProductOnSale,
  isProductPurchasable,
} from '../utils/product-pricing';

const NAME_LINES = 2;

function ProductCardComponent({ product }: { product: Product }) {
  const addToCart = useAddToCart();
  const conditions = usePriceConditions();
  const { isHovered, handlers } = useInteractionState();
  const isPurchasable = isProductPurchasable(product);
  const hasVariants = product.variants.length > 0;
  const isOnSale = isProductOnSale(product);
  const productHref = `/produto/${product.slug}` as const;

  const handleBuy = () => {
    // Products with flavors/sizes require a choice on the detail page.
    if (hasVariants) {
      router.push(productHref);
      return;
    }
    addToCart(product, null);
  };

  return (
    <View
      {...handlers}
      style={[styles.card, isHovered && styles.cardHovered]}
      testID={`product-card-${product.slug}`}
    >
      <View style={styles.favorite}>
        <FavoriteButton productId={product.id} productName={product.name} />
      </View>
      {isOnSale ? (
        <View style={styles.saleBadge}>
          <Badge label={`-${getDiscountPercentage(product)}%`} tone="dark" />
        </View>
      ) : null}
      <Link href={productHref} accessibilityLabel={`Ver detalhes de ${product.name}`}>
        <View style={styles.linkArea}>
          <SmartImage
            source={product.images[0]?.url}
            alt={product.images[0]?.alt ?? product.name}
            style={styles.image}
          />
          <View style={styles.info}>
            <AppText variant="small" numberOfLines={NAME_LINES} style={styles.name}>
              {product.name}
            </AppText>
            <AppText variant="caption" color="textSecondary" numberOfLines={1}>
              {product.brandName} · {product.specifications.netWeight}
            </AppText>
          </View>
        </View>
      </Link>
      <View style={styles.footer}>
        {isPurchasable ? (
          <Price
            priceInCents={product.pricing.priceInCents}
            compareAtPriceInCents={product.pricing.compareAtPriceInCents}
            conditions={conditions}
          />
        ) : (
          <View style={styles.unavailable}>
            <Badge label="Indisponível" tone="neutral" />
            <AppText variant="caption" color="textSecondary">
              Sem estoque no momento
            </AppText>
          </View>
        )}
        <Button
          label={!isPurchasable ? 'Indisponível' : hasVariants ? 'Escolher' : 'Comprar'}
          icon={isPurchasable ? ShoppingCart : undefined}
          size="sm"
          fullWidth
          disabled={!isPurchasable}
          onPress={handleBuy}
          accessibilityLabel={
            hasVariants ? `Escolher opções de ${product.name}` : `Comprar ${product.name}`
          }
          testID={`buy-${product.slug}`}
        />
      </View>
    </View>
  );
}

export const ProductCard = memo(ProductCardComponent);

export function ProductCardSkeleton() {
  return (
    <View style={styles.card}>
      <Skeleton height={160} style={styles.skeletonBlock} />
      <Skeleton height={14} width="80%" style={styles.skeletonBlock} />
      <Skeleton height={12} width="50%" style={styles.skeletonBlock} />
      <Skeleton height={22} width="60%" style={styles.skeletonBlock} />
      <Skeleton height={36} style={[styles.skeletonBlock, styles.skeletonButton]} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: colors.productCard,
    borderRadius: radius.lg,
    padding: spacing.md,
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: colors.productCard,
  },
  cardHovered: { borderColor: colors.borderStrong },
  favorite: { position: 'absolute', top: spacing.xs, right: spacing.xs, zIndex: 1 },
  saleBadge: { position: 'absolute', top: spacing.md, left: spacing.md, zIndex: 1 },
  linkArea: { gap: spacing.sm, width: '100%' },
  image: { width: '100%', aspectRatio: 1, maxHeight: 200, alignSelf: 'center' },
  info: { gap: spacing.xxs },
  name: { minHeight: 36 },
  footer: { marginTop: 'auto', gap: spacing.sm },
  unavailable: { gap: spacing.xs, minHeight: 64, justifyContent: 'center' },
  // The card shares the skeleton's gray, so its placeholders use the darker border tone.
  skeletonBlock: { backgroundColor: colors.border },
  skeletonButton: { borderRadius: radius.pill },
});
