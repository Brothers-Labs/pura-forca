import { Link } from 'expo-router';
import { StyleSheet } from 'react-native';

import { brandAssets } from '@/shared/assets/asset-manifest';
import { SmartImage } from '@/shared/components/smart-image';
import { radius } from '@/shared/theme';

/**
 * Renders the client's original logo file untouched (only the outer margins were
 * cropped). The dark textured background is part of the original artwork.
 */
export function BrandLogo({ height, isLink = true }: { height: number; isLink?: boolean }) {
  const image = (
    <SmartImage
      source={brandAssets.logo}
      alt="Pura Força Suplementos"
      priority="high"
      placeholderLabel={null}
      style={[styles.logo, { height, width: height * brandAssets.logoAspectRatio }]}
    />
  );
  if (!isLink) return image;
  return (
    <Link href="/" accessibilityLabel="Pura Força Suplementos — página inicial">
      {image}
    </Link>
  );
}

const styles = StyleSheet.create({
  logo: { borderRadius: radius.sm, overflow: 'hidden' },
});
