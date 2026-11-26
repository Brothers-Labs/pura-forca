import type { Href } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { env } from '@/core/config/env';
import { ProductCardSkeleton } from '@/features/products/components/product-card';
import { ProductShelf } from '@/features/products/components/product-shelf';
import { StoreScreen } from '@/features/store/components/store-screen';
import { useStoreSettings } from '@/features/store/hooks/use-store';
import { Container } from '@/shared/components/container';
import { JsonLd, Seo } from '@/shared/components/seo';
import { ErrorState, Skeleton } from '@/shared/components/state-views';
import { spacing } from '@/shared/theme';

import { BenefitsBar } from '../components/benefits-bar';
import { BrandsStrip } from '../components/brands-strip';
import { HeroCarousel } from '../components/hero-carousel';
import { PartnersCta } from '../components/partners-cta';
import { SecondaryBanners } from '../components/secondary-banners';
import { useHomeContent } from '../hooks/use-home-content';
import type { HomeSection } from '../models/home.schema';
import type { HomeContent } from '../repositories/home.repository';

function HomeSkeleton() {
  return (
    <Container style={styles.skeleton}>
      <Skeleton height={280} />
      <View style={styles.skeletonRow}>
        {Array.from({ length: 4 }, (_, index) => (
          <View key={index} style={styles.skeletonCell}>
            <ProductCardSkeleton />
          </View>
        ))}
      </View>
    </Container>
  );
}

function renderSection(section: HomeSection, content: HomeContent) {
  switch (section.type) {
    case 'hero':
      return <HeroCarousel banners={content.heroBanners} />;
    case 'benefits':
      return <BenefitsBar benefits={content.benefits} />;
    case 'secondary_banners':
      return (
        <Container>
          <SecondaryBanners banners={content.secondaryBanners} />
        </Container>
      );
    case 'product_shelf':
      return (
        <Container>
          <ProductShelf
            title={section.title}
            products={content.shelves[section.id] ?? []}
            viewAllHref={section.viewAllHref as Href | null}
          />
        </Container>
      );
    case 'brands':
      return (
        <Container>
          <BrandsStrip title={section.title} brands={content.brands} />
        </Container>
      );
    case 'partners_cta':
      return (
        <Container>
          <PartnersCta {...section} />
        </Container>
      );
  }
}

export function HomeScreen() {
  const { data: content, isPending, isError, error, refetch } = useHomeContent();
  const { data: settings } = useStoreSettings();
  const title = settings ? `${settings.name} | ${settings.slogan}` : 'Pura Força Suplementos';

  return (
    <StoreScreen isFullBleed testID="home-screen">
      <Seo
        title={title}
        description="Suplementos alimentares, whey protein, creatina, vitaminas e acessórios. Produtos originais direto de fábrica."
        path="/"
      />
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'Organization',
          name: settings?.name ?? 'Pura Força Suplementos',
          url: env.siteUrl,
          slogan: settings?.slogan,
          ...(settings?.socialLinks.length
            ? { sameAs: settings.socialLinks.map((link) => link.url) }
            : {}),
        }}
      />
      {isPending ? <HomeSkeleton /> : null}
      {isError ? <ErrorState error={error} onRetry={() => void refetch()} /> : null}
      {content ? (
        <View style={styles.sections}>
          {content.sections.map((section) => (
            <View key={section.id}>{renderSection(section, content)}</View>
          ))}
        </View>
      ) : null}
    </StoreScreen>
  );
}

const styles = StyleSheet.create({
  sections: { gap: spacing.xl },
  skeleton: { gap: spacing.xl, paddingTop: spacing.xl },
  skeletonRow: { flexDirection: 'row', gap: spacing.md },
  skeletonCell: { flex: 1 },
});
