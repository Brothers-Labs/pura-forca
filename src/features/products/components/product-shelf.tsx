import type { Href } from 'expo-router';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { DeferredContent } from '@/shared/components/deferred-content';
import { IconButton } from '@/shared/components/icon-button';
import { SectionHeader } from '@/shared/components/navigation-elements';
import { Skeleton } from '@/shared/components/state-views';
import { useBreakpoint, useResponsiveValue } from '@/shared/hooks/use-breakpoint';
import { spacing } from '@/shared/theme';

import type { Product } from '../models/product.schema';
import { ProductCard, ProductCardSkeleton } from './product-card';

const SKELETON_CARD_COUNT = 5;
/** Smallest skeleton card: on a phone the row is cut, like the swipeable shelf it stands for. */
const SKELETON_CARD_MIN_WIDTH = 136;

/** One row of card placeholders that lays out without a measured width. */
function ShelfCardsSkeleton() {
  return (
    <View style={styles.skeletonRow}>
      {Array.from({ length: SKELETON_CARD_COUNT }, (_, index) => (
        <View key={index} style={styles.skeletonCell}>
          <ProductCardSkeleton />
        </View>
      ))}
    </View>
  );
}

/** Placeholder for a whole shelf, title included, while its products load. */
export function ProductShelfSkeleton() {
  return (
    <View style={styles.section}>
      <Skeleton height={24} width={180} />
      <ShelfCardsSkeleton />
    </View>
  );
}

interface ProductShelfProps {
  readonly title: string;
  readonly products: readonly Product[];
  readonly viewAllHref?: Href | null;
}

/**
 * Desktop/tablet: paged row with arrows (5 / 4 / 3 per row). Mobile: native horizontal
 * swipe showing two cards with a peek of the next one.
 */
export function ProductShelf({ title, products, viewAllHref }: ProductShelfProps) {
  const { isMobile } = useBreakpoint();
  const perPage = useResponsiveValue({ mobile: 2, tablet: 3, desktop: 5 });
  const [width, setWidth] = useState(0);
  const [page, setPage] = useState(0);
  const totalPages = Math.max(1, Math.ceil(products.length / perPage));
  const safePage = Math.min(page, totalPages - 1);
  const isMeasured = width > 0;
  const cardWidth = isMeasured ? (width - spacing.md * (perPage - 1)) / perPage : 0;

  return (
    <View style={styles.section} role="region" aria-label={title}>
      <SectionHeader title={title} actionLabel="Ver todos" actionHref={viewAllHref ?? null} />
      <View style={styles.row} onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
        {/* Card widths come from the measured row; until then the cards would collapse to zero. */}
        <DeferredContent isReady={isMeasured} fallback={<ShelfCardsSkeleton />}>
          {isMobile ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              snapToInterval={cardWidth * 0.9 + spacing.md}
              decelerationRate="fast"
              contentContainerStyle={styles.scrollContent}
            >
              {products.map((product) => (
                <View key={product.id} style={{ width: cardWidth * 0.9 }}>
                  <ProductCard product={product} />
                </View>
              ))}
            </ScrollView>
          ) : (
            <View style={styles.pagedRow}>
              {products.slice(safePage * perPage, safePage * perPage + perPage).map((product) => (
                <View key={product.id} style={{ width: cardWidth }}>
                  <ProductCard product={product} />
                </View>
              ))}
            </View>
          )}
        </DeferredContent>
        {isMeasured && !isMobile && totalPages > 1 ? (
          <>
            <View style={[styles.arrow, styles.arrowLeft]}>
              <IconButton
                icon={ChevronLeft}
                variant="outlined"
                accessibilityLabel={`Produtos anteriores de ${title}`}
                disabled={safePage === 0}
                onPress={() => setPage(safePage - 1)}
              />
            </View>
            <View style={[styles.arrow, styles.arrowRight]}>
              <IconButton
                icon={ChevronRight}
                variant="outlined"
                accessibilityLabel={`Próximos produtos de ${title}`}
                disabled={safePage >= totalPages - 1}
                onPress={() => setPage(safePage + 1)}
              />
            </View>
          </>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.md },
  row: { position: 'relative' },
  pagedRow: { flexDirection: 'row', gap: spacing.md, alignItems: 'stretch' },
  scrollContent: { gap: spacing.md, paddingRight: spacing.md },
  arrow: { position: 'absolute', top: '40%' },
  arrowLeft: { left: -spacing.xl },
  arrowRight: { right: -spacing.xl },
  skeletonRow: { flexDirection: 'row', gap: spacing.md, overflow: 'hidden' },
  skeletonCell: { flex: 1, minWidth: SKELETON_CARD_MIN_WIDTH },
});
