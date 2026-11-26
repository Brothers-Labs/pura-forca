import { Image, type ImageContentFit } from 'expo-image';
import { ImageOff } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { resolveImageSource } from '@/shared/assets/asset-resolver';
import { colors, spacing } from '@/shared/theme';

import { AppText } from './app-text';

export interface SmartImageProps {
  readonly source: string | null | undefined;
  readonly alt: string;
  readonly style?: StyleProp<ViewStyle>;
  readonly contentFit?: ImageContentFit;
  readonly priority?: 'low' | 'normal' | 'high';
  readonly placeholderLabel?: string | null;
}

/**
 * Data-driven image with caching, lazy loading and an accessible fallback when the asset
 * is missing or fails to load (no broken-image icons, no external placeholders).
 */
export function SmartImage({
  source,
  alt,
  style,
  contentFit = 'contain',
  priority = 'normal',
  placeholderLabel = 'Imagem em breve',
}: SmartImageProps) {
  const [hasFailed, setHasFailed] = useState(false);
  const resolved = resolveImageSource(source);

  if (!resolved || hasFailed) {
    return (
      <View style={[styles.placeholder, style]} accessibilityRole="image" accessibilityLabel={alt}>
        <ImageOff size={28} color={colors.textMuted} strokeWidth={1.4} />
        {placeholderLabel ? (
          <AppText variant="caption" color="textMuted" align="center">
            {placeholderLabel}
          </AppText>
        ) : null}
      </View>
    );
  }

  return (
    <View style={style}>
      <Image
        source={resolved}
        alt={alt}
        accessibilityLabel={alt}
        style={styles.fill}
        contentFit={contentFit}
        priority={priority}
        cachePolicy="memory-disk"
        transition={0}
        onError={() => setHasFailed(true)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { width: '100%', height: '100%' },
  placeholder: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    backgroundColor: 'rgba(0, 0, 0, 0.03)',
  },
});
