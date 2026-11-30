import { SlidersHorizontal } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { ProductQuery } from '@/features/products/models/product.schema';
import { ProductGrid } from '@/features/products/components/product-grid';
import { useProductList } from '@/features/products/hooks/use-products';
import { DEFAULT_PAGE_SIZE } from '@/features/products/utils/product-query';
import { StoreScreen } from '@/features/store/components/store-screen';
import { AppText } from '@/shared/components/app-text';
import { Button } from '@/shared/components/button';
import { ModalDialog } from '@/shared/components/modal-dialog';
import {
  Breadcrumb,
  Pagination,
  type BreadcrumbItem,
} from '@/shared/components/navigation-elements';
import { Seo } from '@/shared/components/seo';
import { EmptyState, ErrorState } from '@/shared/components/state-views';
import { useBreakpoint } from '@/shared/hooks/use-breakpoint';
import { spacing } from '@/shared/theme';
import { pluralize } from '@/shared/utils/text';

import { FilterPanel } from '../components/filter-panel';
import { SortSelect } from '../components/sort-select';
import { useCatalogFilters } from '../hooks/use-catalog-filters';
import { countActiveFilters, toProductQuery } from '../utils/catalog-url-state';

export interface CatalogScreenProps {
  readonly title: string;
  readonly description?: string | null;
  readonly seoTitle: string;
  readonly seoDescription: string;
  readonly path: string;
  readonly breadcrumb: readonly BreadcrumbItem[];
  /** Fixed constraints for this listing (category, brand, search term, offers). */
  readonly scope: Partial<ProductQuery>;
  readonly emptyMessage?: string;
  /** Shown under the empty state, e.g. other products so the shopper is not left stranded. */
  readonly emptyContent?: React.ReactNode;
  /** Internal search results must stay out of the index (endless, thin URL variations). */
  readonly noIndex?: boolean;
}

export function CatalogScreen({
  title,
  description,
  seoTitle,
  seoDescription,
  path,
  breadcrumb,
  scope,
  emptyMessage = 'Nenhum produto encontrado com os filtros selecionados.',
  emptyContent = null,
  noIndex = false,
}: CatalogScreenProps) {
  const { isDesktop } = useBreakpoint();
  const { filters, setFilters, clearFilters } = useCatalogFilters();
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const query = toProductQuery(filters, scope, DEFAULT_PAGE_SIZE);
  const { data, isPending, isError, error, refetch, isPlaceholderData } = useProductList(query);
  const activeFilters = countActiveFilters(filters);

  const filterPanel = (
    <FilterPanel
      filters={filters}
      facets={data?.facets ?? null}
      hideBrandFilter={Boolean(scope.brandSlugs)}
      hideOnSaleFilter={Boolean(scope.onSale)}
      onChange={setFilters}
      onClear={clearFilters}
    />
  );

  return (
    <StoreScreen testID="catalog-screen">
      <Seo title={seoTitle} description={seoDescription} path={path} noIndex={noIndex} />
      <Breadcrumb items={breadcrumb} />
      <View style={styles.heading}>
        <AppText variant="heading1" role="heading" aria-level={1}>
          {title}
        </AppText>
        {description ? <AppText color="textSecondary">{description}</AppText> : null}
      </View>
      <View style={styles.toolbar}>
        <AppText
          variant="small"
          color="textSecondary"
          accessibilityLiveRegion="polite"
          testID="results-count"
        >
          {data
            ? pluralize(data.pagination.totalItems, 'produto encontrado', 'produtos encontrados')
            : ' '}
        </AppText>
        <View style={styles.toolbarActions}>
          {!isDesktop ? (
            <Button
              label={activeFilters > 0 ? `Filtrar (${activeFilters})` : 'Filtrar'}
              icon={SlidersHorizontal}
              size="sm"
              variant="secondary"
              onPress={() => setIsFilterOpen(true)}
            />
          ) : null}
          <SortSelect
            value={filters.sort}
            onChange={(sort) => setFilters({ ...filters, sort, page: 1 })}
          />
        </View>
      </View>
      <View style={styles.body}>
        {isDesktop ? (
          <View style={styles.sidebar} role="complementary" aria-label="Filtros">
            {filterPanel}
          </View>
        ) : null}
        <View style={[styles.results, isPlaceholderData && styles.stale]}>
          {isError ? <ErrorState error={error} onRetry={() => void refetch()} /> : null}
          {!isError && (isPending || (data?.data.length ?? 0) > 0) ? (
            <ProductGrid products={data?.data ?? []} isLoading={isPending} />
          ) : null}
          {data && data.data.length === 0 ? (
            <View style={styles.empty}>
              <EmptyState
                title="Nenhum produto encontrado"
                description={emptyMessage}
                action={
                  activeFilters > 0 ? (
                    <Button label="Limpar filtros" variant="secondary" onPress={clearFilters} />
                  ) : null
                }
              />
              {emptyContent}
            </View>
          ) : null}
          {data ? (
            <Pagination
              page={data.pagination.page}
              totalPages={data.pagination.totalPages}
              onChange={(page) => setFilters({ ...filters, page })}
            />
          ) : null}
        </View>
      </View>
      <ModalDialog
        isVisible={isFilterOpen}
        title="Filtros"
        onClose={() => setIsFilterOpen(false)}
        placement="right"
        footer={<Button label="Ver resultados" fullWidth onPress={() => setIsFilterOpen(false)} />}
      >
        {filterPanel}
      </ModalDialog>
    </StoreScreen>
  );
}

const styles = StyleSheet.create({
  heading: { gap: spacing.xs },
  toolbar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  toolbarActions: { flexDirection: 'row', gap: spacing.sm },
  body: { flexDirection: 'row', gap: spacing.xl, alignItems: 'flex-start' },
  sidebar: { width: 250 },
  results: { flex: 1, minWidth: 0 },
  stale: { opacity: 0.6 },
  empty: { gap: spacing.xl },
});
