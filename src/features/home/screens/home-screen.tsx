import type { Href } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { env } from '@/core/config/env';
import { ProductShelf, ProductShelfSkeleton } from '@/features/products/components/product-shelf';
import { StoreScreen } from '@/features/store/components/store-screen';
import { useStoreSettings } from '@/features/store/hooks/use-store';
import { Container } from '@/shared/components/container';
import { brandAssets } from '@/shared/assets/asset-manifest';
import { AppText } from '@/shared/components/app-text';
import { DeferredContent } from '@/shared/components/deferred-content';
import { JsonLd, Seo } from '@/shared/components/seo';
import { ErrorState, Skeleton, SkeletonGroup } from '@/shared/components/state-views';
import { useIsHydrated } from '@/shared/hooks/use-is-hydrated';
import { spacing } from '@/shared/theme';
import { buildSiteUrl } from '@/shared/utils/site-url';
import { buildOrganization, buildWebSite } from '@/shared/utils/structured-data';

import { BenefitsBar } from '../components/benefits-bar';
import { BrandsStrip } from '../components/brands-strip';
import { HeroCarousel } from '../components/hero-carousel';
import { PartnersCta } from '../components/partners-cta';
import { SecondaryBanners } from '../components/secondary-banners';
import { useHomeContent } from '../hooks/use-home-content';
import type { HomeSection } from '../models/home.schema';
import type { HomeContent } from '../repositories/home.repository';

/** Mirrors the first sections (hero, benefits, two shelves) without depending on the viewport. */
function HomeSkeleton() {
  return (
    <SkeletonGroup label="Carregando a loja…" style={styles.skeleton} testID="home-skeleton">
      <Skeleton height={HERO_SKELETON_HEIGHT} style={styles.skeletonHero} />
      <Container style={styles.skeletonSections}>
        <Skeleton height={BENEFITS_SKELETON_HEIGHT} />
        <ProductShelfSkeleton />
        <ProductShelfSkeleton />
      </Container>
    </SkeletonGroup>
  );
}

const HERO_SKELETON_HEIGHT = 300;
const BENEFITS_SKELETON_HEIGHT = 56;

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
  // The static HTML has no viewport, so every section is laid out as mobile until hydration.
  const isHydrated = useIsHydrated();
  const storeName = settings?.name ?? env.appName;
  const title = settings ? `${settings.name} | ${settings.slogan}` : storeName;
  const siteUrl = buildSiteUrl('/');

  return (
    <StoreScreen isFullBleed testID="home-screen">
      <Seo
        title={title}
        description="Suplementos alimentares, whey protein, creatina, vitaminas e acessórios. Produtos originais direto de fábrica."
        path="/"
        imageUrl={buildSiteUrl(brandAssets.logo)}
        imageAlt={storeName}
      />
      <JsonLd
        data={buildOrganization({
          name: storeName,
          siteUrl,
          logoUrl: buildSiteUrl(brandAssets.logo),
          slogan: settings?.slogan ?? null,
          sameAs: settings?.socialLinks.map((link) => link.url) ?? [],
        })}
      />
      <JsonLd data={buildWebSite({ name: storeName, siteUrl })} />
      {/* The mockup has no visible page title; the hero headings rotate and stay at level 2. */}
      <AppText role="heading" aria-level={1} style={styles.visuallyHidden}>
        {settings ? `${settings.name}: ${settings.slogan}` : storeName}
      </AppText>
      {isPending ? <HomeSkeleton /> : null}
      {isError ? <ErrorState error={error} onRetry={() => void refetch()} /> : null}
      {content ? (
        <DeferredContent isReady={isHydrated} fallback={<HomeSkeleton />} style={styles.sections}>
          {content.sections.map((section) => (
            <View key={section.id}>{renderSection(section, content)}</View>
          ))}
        </DeferredContent>
      ) : null}
    </StoreScreen>
  );
}

const styles = StyleSheet.create({
  visuallyHidden: {
    position: 'absolute',
    width: 1,
    height: 1,
    margin: -1,
    overflow: 'hidden',
  },
  sections: { gap: spacing.xl },
  skeleton: { gap: spacing.xl },
  skeletonHero: { borderRadius: 0 },
  skeletonSections: { gap: spacing.xl },
});
