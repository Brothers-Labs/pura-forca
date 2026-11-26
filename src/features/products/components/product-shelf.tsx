import type { Href } from 'expo-router';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { SectionHeader } from '@/shared/components/navigation-elements';
import { IconButton } from '@/shared/components/icon-button';
import { useBreakpoint, useResponsiveValue } from '@/shared/hooks/use-breakpoint';
import { spacing } from '@/shared/theme';

import type { Product } from '../models/product.schema';
import { ProductCard } from './product-card';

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
  const cardWidth = width > 0 ? (width - spacing.md * (perPage - 1)) / perPage : 0;

  return (
    <View style={styles.section} role="region" aria-label={title}>
      <SectionHeader title={title} actionLabel="Ver todos" actionHref={viewAllHref ?? null} />
      <View style={styles.row} onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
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
        {!isMobile && totalPages > 1 ? (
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
});
