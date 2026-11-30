import { Pressable, StyleSheet, View } from 'react-native';

import type { Product } from '@/features/products/models/product.schema';
import { AppText } from '@/shared/components/app-text';
import { Listbox } from '@/shared/components/listbox';
import { SmartImage } from '@/shared/components/smart-image';
import { colors, radius, spacing } from '@/shared/theme';
import { formatCurrency } from '@/shared/utils/money';

interface SearchSuggestionsProps {
  readonly listId: string;
  readonly term: string;
  readonly products: readonly Product[];
  readonly activeIndex: number;
  readonly isLoading: boolean;
  /** Fired on pointer down, before the input blurs, so the list stays open until the press. */
  readonly onPressStart: () => void;
  readonly onHighlight: (index: number) => void;
  readonly onSelectProduct: (product: Product) => void;
  readonly onSeeAll: () => void;
}

export function suggestionOptionId(listId: string, index: number): string {
  return `${listId}-option-${index}`;
}

export function SearchSuggestions({
  listId,
  term,
  products,
  activeIndex,
  isLoading,
  onPressStart,
  onHighlight,
  onSelectProduct,
  onSeeAll,
}: SearchSuggestionsProps) {
  return (
    <View style={styles.panel} testID="search-suggestions">
      {products.length === 0 ? (
        <AppText variant="small" color="textSecondary" style={styles.message}>
          {isLoading ? 'Buscando produtos…' : `Nenhum produto para “${term}”.`}
        </AppText>
      ) : (
        <Listbox id={listId} label="Sugestões de produtos">
          {products.map((product, index) => (
            <Pressable
              key={product.id}
              id={suggestionOptionId(listId, index)}
              role="option"
              aria-selected={index === activeIndex}
              onHoverIn={() => onHighlight(index)}
              onPressIn={onPressStart}
              onPress={() => onSelectProduct(product)}
              style={[styles.option, index === activeIndex && styles.optionActive]}
              testID="search-suggestion"
            >
              {/* Decorative: the option is announced by its name and price. */}
              <View aria-hidden>
                <SmartImage
                  source={product.images[0]?.url}
                  alt=""
                  placeholderLabel={null}
                  style={styles.thumbnail}
                />
              </View>
              <View style={styles.optionText}>
                <AppText variant="small" numberOfLines={2}>
                  {product.name}
                </AppText>
                <AppText variant="caption" color="textSecondary">
                  {product.brandName} · {formatCurrency(product.pricing.priceInCents)}
                </AppText>
              </View>
            </Pressable>
          ))}
        </Listbox>
      )}
      <Pressable
        role="link"
        onPressIn={onPressStart}
        onPress={onSeeAll}
        style={({ pressed }) => [styles.seeAll, pressed && styles.optionActive]}
        testID="search-see-all"
      >
        <AppText variant="label">Ver todos os resultados para “{term}”</AppText>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    position: 'absolute',
    top: '100%',
    left: 0,
    right: 0,
    marginTop: spacing.xs,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    overflow: 'hidden',
    zIndex: 20,
  },
  message: { padding: spacing.md },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  optionActive: { backgroundColor: colors.backgroundSecondary },
  thumbnail: {
    width: 44,
    height: 44,
    borderRadius: radius.sm,
    backgroundColor: colors.productCard,
  },
  optionText: { flex: 1, gap: spacing.xxs },
  seeAll: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
});
