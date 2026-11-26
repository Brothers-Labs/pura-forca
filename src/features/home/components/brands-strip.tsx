import { Link } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';

import type { Brand } from '@/features/catalog/models/catalog.schema';
import { AppText } from '@/shared/components/app-text';
import { SectionHeader } from '@/shared/components/navigation-elements';
import { SmartImage } from '@/shared/components/smart-image';
import { useInteractionState } from '@/shared/hooks/use-interaction-state';
import { colors, radius, spacing } from '@/shared/theme';

function BrandItem({ brand }: { brand: Brand }) {
  const { isHovered, handlers } = useInteractionState();
  return (
    <Link
      href={`/marcas/${brand.slug}`}
      accessibilityLabel={`Produtos da marca ${brand.name}`}
      {...handlers}
    >
      <View style={[styles.brand, isHovered && styles.brandHovered]}>
        {brand.logoUrl ? (
          <SmartImage
            source={brand.logoUrl}
            alt={brand.name}
            style={styles.logo}
            placeholderLabel={null}
          />
        ) : (
          // Neutral wordmark until the client supplies authorized brand logos.
          <AppText variant="heading3" uppercase color="textSecondary">
            {brand.name}
          </AppText>
        )}
      </View>
    </Link>
  );
}

/** Brand names are informative only and do not imply an official partnership. */
export function BrandsStrip({ title, brands }: { title: string; brands: readonly Brand[] }) {
  return (
    <View style={styles.section} role="region" aria-label={title}>
      <SectionHeader title={title} />
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.row}
      >
        {brands.map((brand) => (
          <BrandItem key={brand.id} brand={brand} />
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.md },
  row: { gap: spacing.md, paddingVertical: spacing.xs },
  brand: {
    minWidth: 150,
    height: 64,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  brandHovered: { borderColor: colors.borderStrong },
  logo: { width: 120, height: 48 },
});
