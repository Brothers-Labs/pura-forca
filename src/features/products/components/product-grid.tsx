import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { spacing } from '@/shared/theme';

import type { Product } from '../models/product.schema';
import { ProductCard, ProductCardSkeleton } from './product-card';

const MIN_CARD_WIDTH = 160;
const MAX_COLUMNS = 5;

export function resolveColumns(containerWidth: number): number {
  if (containerWidth <= 0) return 2;
  const fitting = Math.floor((containerWidth + spacing.md) / (MIN_CARD_WIDTH + spacing.md));
  return Math.max(2, Math.min(MAX_COLUMNS, fitting));
}

/** Responsive grid: column count derives from the measured width, never below two. */
export function ProductGrid({
  products,
  isLoading = false,
  skeletonCount = 10,
}: {
  products: readonly Product[];
  isLoading?: boolean;
  skeletonCount?: number;
}) {
  const [width, setWidth] = useState(0);
  const columns = resolveColumns(width);
  const cellWidth = width > 0 ? (width - spacing.md * (columns - 1)) / columns : undefined;

  return (
    <View
      style={styles.grid}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      role="list"
    >
      {isLoading
        ? Array.from({ length: skeletonCount }, (_, index) => (
            <View key={index} style={[styles.cell, { width: cellWidth }]}>
              <ProductCardSkeleton />
            </View>
          ))
        : products.map((product) => (
            <View key={product.id} style={[styles.cell, { width: cellWidth }]} role="listitem">
              <ProductCard product={product} />
            </View>
          ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  cell: { minWidth: 0, flexGrow: 0 },
});
