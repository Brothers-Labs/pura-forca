import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { resolveImageSource } from '@/shared/assets/asset-resolver';
import { AppText } from '@/shared/components/app-text';
import { Button } from '@/shared/components/button';
import { SmartImage } from '@/shared/components/smart-image';
import { useBreakpoint } from '@/shared/hooks/use-breakpoint';
import { colors, radius, spacing } from '@/shared/theme';

import type { Banner } from '../models/home.schema';
import { resolveBannerHref } from '../utils/banner-href';

function SecondaryBanner({ banner }: { banner: Banner }) {
  const hasProductImage = resolveImageSource(banner.productImage) !== null;
  return (
    <View style={styles.banner}>
      <View style={styles.copy}>
        <AppText variant="heading1" role="heading" aria-level={2}>
          {banner.title}
        </AppText>
        {banner.subtitle ? (
          <AppText variant="body" color="textSecondary" uppercase>
            {banner.subtitle}
          </AppText>
        ) : null}
        <Button
          label={banner.buttonLabel}
          size="sm"
          onPress={() => router.push(resolveBannerHref(banner.action))}
        />
      </View>
      {hasProductImage ? (
        <SmartImage source={banner.productImage} alt={banner.imageAlt} style={styles.image} />
      ) : null}
    </View>
  );
}

export function SecondaryBanners({ banners }: { banners: readonly Banner[] }) {
  const { isMobile } = useBreakpoint();
  return (
    <View style={[styles.row, isMobile && styles.column]}>
      {banners.map((banner) => (
        <SecondaryBanner key={banner.id} banner={banner} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.lg },
  column: { flexDirection: 'column' },
  banner: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.xl,
    minHeight: 160,
    gap: spacing.lg,
  },
  copy: { flex: 1, gap: spacing.sm, alignItems: 'flex-start' },
  image: { width: 140, height: 140 },
});
