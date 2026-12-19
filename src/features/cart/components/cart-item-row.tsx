import { Link } from 'expo-router';
import { Trash2 } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/shared/components/app-text';
import { IconButton } from '@/shared/components/icon-button';
import { QuantitySelector } from '@/shared/components/quantity-selector';
import { SmartImage } from '@/shared/components/smart-image';
import { colors, radius, spacing } from '@/shared/theme';
import { formatCurrency } from '@/shared/utils/money';

import { MAX_QUANTITY_PER_ITEM, type CartItem } from '../models/cart.types';
import { useCartStore } from '../store/cart.store';
import { calculateLineTotal } from '../utils/cart-pricing';

export function CartItemRow({ item, isCompact = false }: { item: CartItem; isCompact?: boolean }) {
  const updateQuantity = useCartStore((state) => state.updateQuantity);
  const removeItem = useCartStore((state) => state.removeItem);

  return (
    <View style={styles.row} testID={`cart-item-${item.slug}`}>
      <SmartImage
        source={item.imageUrl}
        alt={item.name}
        placeholderLabel={null}
        style={[styles.image, isCompact && styles.imageCompact]}
      />
      <View style={styles.details}>
        <Link href={`/produto/${item.slug}`}>
          <AppText variant="small" numberOfLines={2}>
            {item.name}
          </AppText>
        </Link>
        <AppText variant="caption" color="textSecondary">
          {[item.brandName, item.variantName].filter(Boolean).join(' · ')}
        </AppText>
        <AppText variant="caption" color="textSecondary">
          {formatCurrency(item.unitPriceInCents)} cada
        </AppText>
        <View style={styles.actions}>
          <QuantitySelector
            value={item.quantity}
            max={Math.min(item.maxQuantity, MAX_QUANTITY_PER_ITEM)}
            itemLabel={item.name}
            onChange={(quantity) => updateQuantity(item.id, quantity, item.maxQuantity)}
          />
          <IconButton
            icon={Trash2}
            size={18}
            accessibilityLabel={`Remover ${item.name} do carrinho`}
            onPress={() => removeItem(item.id)}
          />
        </View>
      </View>
      <AppText variant="bodyStrong" style={styles.total}>
        {formatCurrency(item.lineTotalInCents ?? calculateLineTotal(item))}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: spacing.md,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  image: { width: 88, height: 88, borderRadius: radius.md, backgroundColor: colors.productCard },
  imageCompact: { width: 64, height: 64 },
  details: { flex: 1, gap: spacing.xxs },
  actions: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.xs },
  total: { minWidth: 84, textAlign: 'right' },
});
