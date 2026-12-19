import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { DeferredContent } from '@/shared/components/deferred-content';
import { SkeletonGroup } from '@/shared/components/state-views';
import { spacing } from '@/shared/theme';

import type { Product } from '../models/product.schema';
import { ProductCard, ProductCardSkeleton } from './product-card';

const MIN_CARD_WIDTH = 160;
const MAX_COLUMNS = 5;
/** Basis of unmeasured skeleton cells: still two per row on a 320px phone. */
const FLUID_CELL_BASIS = 136;

export function resolveColumns(containerWidth: number): number {
  if (containerWidth <= 0) return 2;
  const fitting = Math.floor((containerWidth + spacing.md) / (MIN_CARD_WIDTH + spacing.md));
  return Math.max(2, Math.min(MAX_COLUMNS, fitting));
}

/**
 * Card placeholders. With `cellWidth` they match the measured grid; without it they flow on their
 * own, which is what the static HTML and the first frame need.
 */
function ProductGridSkeleton({
  count,
  cellWidth,
}: {
  readonly count: number;
  readonly cellWidth?: number;
}) {
  const cellStyle =
    cellWidth === undefined ? styles.fluidCell : [styles.cell, { width: cellWidth }];
  return (
    <SkeletonGroup label="Carregando produtos…">
      <View style={styles.grid}>
        {Array.from({ length: count }, (_, index) => (
          <View key={index} style={cellStyle}>
            <ProductCardSkeleton />
          </View>
        ))}
      </View>
    </SkeletonGroup>
  );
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
  const isMeasured = width > 0;
  const columns = resolveColumns(width);
  const cellWidth = isMeasured ? (width - spacing.md * (columns - 1)) / columns : undefined;
  const skeleton = (
    <ProductGridSkeleton
      count={isLoading ? skeletonCount : products.length}
      cellWidth={cellWidth}
    />
  );

  return (
    <View onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
      {isLoading ? (
        skeleton
      ) : (
        <DeferredContent isReady={isMeasured} fallback={skeleton}>
          <View style={styles.grid} role="list">
            {products.map((product) => (
              <View key={product.id} style={[styles.cell, { width: cellWidth }]} role="listitem">
                <ProductCard product={product} />
              </View>
            ))}
          </View>
        </DeferredContent>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  cell: { minWidth: 0, flexGrow: 0 },
  fluidCell: { minWidth: 0, flexGrow: 1, flexBasis: FLUID_CELL_BASIS },
});
