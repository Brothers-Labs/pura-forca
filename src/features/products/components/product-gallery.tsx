import { useRef, useState } from 'react';
import { Pressable, StyleSheet, View, type GestureResponderEvent } from 'react-native';

import { ModalDialog } from '@/shared/components/modal-dialog';
import { SmartImage } from '@/shared/components/smart-image';
import { useBreakpoint } from '@/shared/hooks/use-breakpoint';
import { colors, radius, spacing } from '@/shared/theme';

import type { ProductImage } from '../models/product.schema';

const SWIPE_THRESHOLD_IN_PX = 40;

export function ProductGallery({
  images,
  productName,
}: {
  images: readonly ProductImage[];
  productName: string;
}) {
  const { isDesktop } = useBreakpoint();
  const sorted = [...images].sort((a, b) => a.position - b.position);
  const [index, setIndex] = useState(0);
  const [isZoomOpen, setIsZoomOpen] = useState(false);
  const touchStartX = useRef<number | null>(null);
  const current = sorted[index] ?? null;

  const handleTouchEnd = (event: GestureResponderEvent) => {
    const startX = touchStartX.current;
    touchStartX.current = null;
    if (startX === null || sorted.length < 2) return;
    const deltaX = event.nativeEvent.pageX - startX;
    if (Math.abs(deltaX) < SWIPE_THRESHOLD_IN_PX) return;
    setIndex((value) => (value + (deltaX < 0 ? 1 : -1) + sorted.length) % sorted.length);
  };

  return (
    <View style={styles.container}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={
          isDesktop ? `Ampliar imagem de ${productName}` : (current?.alt ?? productName)
        }
        disabled={!isDesktop || !current}
        onPress={() => setIsZoomOpen(true)}
        onTouchStart={(event) => {
          touchStartX.current = event.nativeEvent.pageX;
        }}
        onTouchEnd={handleTouchEnd}
        style={styles.main}
      >
        <SmartImage
          source={current?.url}
          alt={current?.alt ?? productName}
          priority="high"
          style={styles.mainImage}
        />
      </Pressable>
      {sorted.length > 1 ? (
        <View style={styles.thumbnails} role="tablist" aria-label="Imagens do produto">
          {sorted.map((image, thumbnailIndex) => (
            <Pressable
              key={image.id}
              role="tab"
              accessibilityLabel={`Imagem ${thumbnailIndex + 1} de ${sorted.length}`}
              accessibilityState={{ selected: thumbnailIndex === index }}
              onPress={() => setIndex(thumbnailIndex)}
              style={[styles.thumbnail, thumbnailIndex === index && styles.thumbnailActive]}
            >
              <SmartImage
                source={image.url}
                alt={image.alt}
                placeholderLabel={null}
                style={styles.thumbnailImage}
              />
            </Pressable>
          ))}
        </View>
      ) : null}
      <ModalDialog isVisible={isZoomOpen} title={productName} onClose={() => setIsZoomOpen(false)}>
        <SmartImage
          source={current?.url}
          alt={current?.alt ?? productName}
          style={styles.zoomImage}
        />
      </ModalDialog>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.md },
  main: { backgroundColor: colors.productCard, borderRadius: radius.lg, padding: spacing.xl },
  mainImage: { width: '100%', aspectRatio: 1, maxHeight: 480 },
  thumbnails: { flexDirection: 'row', gap: spacing.sm, flexWrap: 'wrap' },
  thumbnail: {
    width: 72,
    height: 72,
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: 'transparent',
    backgroundColor: colors.productCard,
    padding: spacing.xs,
  },
  thumbnailActive: { borderColor: colors.dark },
  thumbnailImage: { width: '100%', height: '100%' },
  zoomImage: { width: '100%', aspectRatio: 1 },
});
