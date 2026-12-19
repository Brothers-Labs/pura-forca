import { useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { env } from '@/core/config/env';
import { isAppErrorWithCode } from '@/core/errors/app-error';
import { useDependencies } from '@/core/providers/dependencies-context';
import { ShippingCalculator } from '@/features/shipping/components/shipping-calculator';
import { StoreScreen } from '@/features/store/components/store-screen';
import { useFaq, useStoreSettings } from '@/features/store/hooks/use-store';
import { Breadcrumb } from '@/shared/components/navigation-elements';
import { JsonLd, Seo } from '@/shared/components/seo';
import {
  EmptyState,
  ErrorState,
  Skeleton,
  SkeletonGroup,
  TextSkeleton,
} from '@/shared/components/state-views';
import { Surface } from '@/shared/components/surface';
import { useBreakpoint } from '@/shared/hooks/use-breakpoint';
import { spacing } from '@/shared/theme';

import { ProductDetailsSections } from '../components/product-details-sections';
import { ProductGallery } from '../components/product-gallery';
import { ProductPurchasePanel } from '../components/product-purchase-panel';
import { ProductShelf } from '../components/product-shelf';
import { useProduct, useProductReviews, useRelatedProducts } from '../hooks/use-products';
import {
  buildProductPath,
  buildProductStructuredData,
  listProductImageUrls,
} from '../utils/product-structured-data';

const FAQ_LIMIT = 3;

export function ProductDetailScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const { isDesktop } = useBreakpoint();
  const { capabilities } = useDependencies();
  const productQuery = useProduct(typeof slug === 'string' ? slug : '');
  const product = productQuery.data;
  const reviewsQuery = useProductReviews(product?.id);
  const relatedQuery = useRelatedProducts(product?.id);
  const faqQuery = useFaq();
  const { data: settings } = useStoreSettings();

  if (productQuery.isPending) {
    return (
      <StoreScreen>
        <SkeletonGroup
          label="Carregando produto…"
          style={[styles.top, isDesktop && styles.topDesktop]}
        >
          <Skeleton height={420} style={styles.column} />
          <View style={[styles.column, styles.skeletonPanel]}>
            <Skeleton height={12} width="30%" />
            <Skeleton height={28} width="85%" />
            <Skeleton height={32} width="40%" />
            <TextSkeleton lines={3} />
            <Skeleton height={48} />
            <Skeleton height={48} />
          </View>
        </SkeletonGroup>
      </StoreScreen>
    );
  }

  if (productQuery.isError || !product) {
    return (
      <StoreScreen>
        <Seo
          title="Produto não encontrado | Pura Força"
          description="Produto não encontrado."
          path="/404"
          noIndex
        />
        {isAppErrorWithCode(productQuery.error, 'PRODUCT_NOT_FOUND') ? (
          <EmptyState
            title="Produto não encontrado"
            description="O produto pode ter sido removido ou o endereço está incorreto."
          />
        ) : (
          <ErrorState error={productQuery.error} onRetry={() => void productQuery.refetch()} />
        )}
      </StoreScreen>
    );
  }

  return (
    <StoreScreen testID="product-detail-screen">
      <Seo
        title={product.seo.title}
        description={product.seo.description}
        path={buildProductPath(product)}
        imageUrl={listProductImageUrls(product)[0] ?? null}
        imageAlt={product.name}
        type="product"
      />
      <JsonLd data={buildProductStructuredData(product, settings?.name ?? env.appName)} />
      <Breadcrumb
        items={[
          { label: 'Início', href: '/' },
          { label: product.categoryName, href: `/categorias/${product.categorySlug}` },
          { label: product.name },
        ]}
      />
      <View style={[styles.top, isDesktop && styles.topDesktop]}>
        <View style={styles.column}>
          <ProductGallery images={product.images} productName={product.name} />
        </View>
        <View style={[styles.column, styles.purchaseColumn]}>
          <ProductPurchasePanel
            product={product}
            reviewSummary={reviewsQuery.data?.summary ?? null}
          />
          {capabilities.shippingQuotes ? (
            <Surface title="Frete e prazo">
              <ShippingCalculator
                items={[{ productId: product.id, variantId: null, quantity: 1 }]}
              />
            </Surface>
          ) : null}
        </View>
      </View>
      <ProductDetailsSections
        product={product}
        reviews={reviewsQuery.data?.reviews ?? []}
        faq={(faqQuery.data ?? []).slice(0, FAQ_LIMIT)}
      />
      {relatedQuery.data && relatedQuery.data.length > 0 ? (
        <ProductShelf title="Produtos relacionados" products={relatedQuery.data} />
      ) : null}
    </StoreScreen>
  );
}

const styles = StyleSheet.create({
  top: { gap: spacing.xl },
  topDesktop: { flexDirection: 'row', alignItems: 'flex-start' },
  column: { flex: 1, minWidth: 0 },
  skeletonPanel: { gap: spacing.md },
  purchaseColumn: { gap: spacing.lg },
});
