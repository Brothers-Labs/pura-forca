import { ChevronLeft, ChevronRight, ZoomIn, ZoomOut } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View, type GestureResponderEvent } from 'react-native';

import { AppText } from '@/shared/components/app-text';
import { IconButton } from '@/shared/components/icon-button';
import { SmartImage } from '@/shared/components/smart-image';
import { colors, radius, spacing } from '@/shared/theme';

import type { ProductImage } from '../models/product.schema';

const ZOOM_SCALE = 2.5;

interface ZoomOrigin {
  readonly x: number;
  readonly y: number;
}

interface ProductImageZoomProps {
  readonly images: readonly ProductImage[];
  readonly index: number;
  readonly productName: string;
  readonly onIndexChange: (index: number) => void;
}

/**
 * Tapping the image magnifies the point that was touched; tapping again restores it. The
 * buttons offer the same through the keyboard and screen readers.
 */
export function ProductImageZoom({
  images,
  index,
  productName,
  onIndexChange,
}: ProductImageZoomProps) {
  const [origin, setOrigin] = useState<ZoomOrigin | null>(null);
  const [frameSize, setFrameSize] = useState({ width: 0, height: 0 });
  const current = images[index] ?? null;
  const isZoomed = origin !== null;

  const zoomAtCenter = () => setOrigin({ x: frameSize.width / 2, y: frameSize.height / 2 });
  const toggleAtTouch = (event: GestureResponderEvent) => {
    if (isZoomed) {
      setOrigin(null);
      return;
    }
    setOrigin({ x: event.nativeEvent.locationX, y: event.nativeEvent.locationY });
  };
  const showImage = (step: 1 | -1) => {
    setOrigin(null);
    onIndexChange((index + step + images.length) % images.length);
  };

  return (
    <View style={styles.container}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={isZoomed ? 'Reduzir imagem' : 'Ampliar imagem'}
        onPress={toggleAtTouch}
        onLayout={(event) => setFrameSize(event.nativeEvent.layout)}
        style={[styles.frame, isZoomed ? styles.frameZoomed : styles.frameIdle]}
        testID="product-zoom-frame"
      >
        <View
          style={[
            styles.image,
            styles.passThrough,
            origin
              ? {
                  transform: [{ scale: ZOOM_SCALE }],
                  transformOrigin: `${origin.x}px ${origin.y}px`,
                }
              : null,
          ]}
        >
          <SmartImage
            source={current?.url}
            alt={current?.alt ?? productName}
            priority="high"
            style={styles.image}
          />
        </View>
      </Pressable>
      <View style={styles.controls}>
        {images.length > 1 ? (
          <IconButton
            icon={ChevronLeft}
            variant="outlined"
            accessibilityLabel="Imagem anterior"
            onPress={() => showImage(-1)}
          />
        ) : null}
        <IconButton
          icon={isZoomed ? ZoomOut : ZoomIn}
          variant="outlined"
          accessibilityLabel={isZoomed ? 'Reduzir imagem' : 'Ampliar imagem'}
          onPress={isZoomed ? () => setOrigin(null) : zoomAtCenter}
          testID="product-zoom-toggle"
        />
        {images.length > 1 ? (
          <IconButton
            icon={ChevronRight}
            variant="outlined"
            accessibilityLabel="Próxima imagem"
            onPress={() => showImage(1)}
          />
        ) : null}
      </View>
      {images.length > 1 ? (
        <AppText variant="caption" color="textSecondary" align="center">
          Imagem {index + 1} de {images.length}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.md },
  frame: {
    width: '100%',
    aspectRatio: 1,
    overflow: 'hidden',
    borderRadius: radius.md,
    backgroundColor: colors.productCard,
  },
  frameIdle: { cursor: 'zoom-in' },
  frameZoomed: { cursor: 'zoom-out' },
  image: { width: '100%', height: '100%' },
  // Keeps the Pressable as the touch target, so locationX/Y ignore the image transform.
  passThrough: { pointerEvents: 'none' },
  controls: { flexDirection: 'row', justifyContent: 'center', gap: spacing.sm },
});
