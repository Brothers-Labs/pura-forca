import { useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { isAppErrorWithCode } from '@/core/errors/app-error';
import { ShippingCalculator } from '@/features/shipping/components/shipping-calculator';
import { StoreScreen } from '@/features/store/components/store-screen';
import { useFaq } from '@/features/store/hooks/use-store';
import { Breadcrumb } from '@/shared/components/navigation-elements';
import { buildCanonicalUrl, JsonLd, Seo } from '@/shared/components/seo';
import { EmptyState, ErrorState, Skeleton } from '@/shared/components/state-views';
import { Surface } from '@/shared/components/surface';
import { useBreakpoint } from '@/shared/hooks/use-breakpoint';
import { spacing } from '@/shared/theme';

import { ProductDetailsSections } from '../components/product-details-sections';
import { ProductGallery } from '../components/product-gallery';
import { ProductPurchasePanel } from '../components/product-purchase-panel';
import { ProductShelf } from '../components/product-shelf';
import { useProduct, useProductReviews, useRelatedProducts } from '../hooks/use-products';
import type { Product } from '../models/product.schema';
import { isProductPurchasable } from '../utils/product-pricing';

const FAQ_LIMIT = 3;

/** Product + Offer structured data. Reviews are deliberately omitted (no demo ratings). */
function buildProductJsonLd(product: Product) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    sku: product.sku,
    description: product.shortDescription,
    brand: { '@type': 'Brand', name: product.brandName },
    offers: {
      '@type': 'Offer',
      url: buildCanonicalUrl(`/produto/${product.slug}`),
      priceCurrency: product.pricing.currency,
      price: (product.pricing.priceInCents / 100).toFixed(2),
      availability: isProductPurchasable(product)
        ? 'https://schema.org/InStock'
        : 'https://schema.org/OutOfStock',
    },
  };
}

export function ProductDetailScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const { isDesktop } = useBreakpoint();
  const productQuery = useProduct(typeof slug === 'string' ? slug : '');
  const product = productQuery.data;
  const reviewsQuery = useProductReviews(product?.id);
  const relatedQuery = useRelatedProducts(product?.id);
  const faqQuery = useFaq();

  if (productQuery.isPending) {
    return (
      <StoreScreen>
        <View style={[styles.top, isDesktop && styles.topDesktop]}>
          <Skeleton height={420} style={styles.column} />
          <Skeleton height={420} style={styles.column} />
        </View>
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
        path={`/produto/${product.slug}`}
        type="product"
      />
      <JsonLd data={buildProductJsonLd(product)} />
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
          <Surface title="Frete e prazo">
            <ShippingCalculator items={[{ productId: product.id, variantId: null, quantity: 1 }]} />
          </Surface>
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
  purchaseColumn: { gap: spacing.lg },
});
