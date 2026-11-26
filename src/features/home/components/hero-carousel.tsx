import { router } from 'expo-router';
import { ChevronLeft, ChevronRight, ChevronRightCircle } from 'lucide-react-native';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View, type GestureResponderEvent } from 'react-native';

import { resolveImageSource } from '@/shared/assets/asset-resolver';
import { AppText } from '@/shared/components/app-text';
import { Button } from '@/shared/components/button';
import { Container } from '@/shared/components/container';
import { IconButton } from '@/shared/components/icon-button';
import { SmartImage } from '@/shared/components/smart-image';
import { useBreakpoint } from '@/shared/hooks/use-breakpoint';
import { useReducedMotion } from '@/shared/hooks/use-reduced-motion';
import { colors, radius, spacing } from '@/shared/theme';

import type { Banner } from '../models/home.schema';
import { resolveBannerHref } from '../utils/banner-href';

const AUTOPLAY_INTERVAL_IN_MS = 6000;
const SWIPE_THRESHOLD_IN_PX = 40;

interface HeroCarouselProps {
  readonly banners: readonly Banner[];
  readonly autoplay?: boolean;
}

function HeroSlide({ banner, isMobile }: { banner: Banner; isMobile: boolean }) {
  const photo = isMobile ? banner.mobileImage : banner.desktopImage;
  const hasPhoto = resolveImageSource(photo) !== null;
  const hasProduct = resolveImageSource(banner.productImage) !== null;
  const href = resolveBannerHref(banner.action);

  return (
    <View style={[styles.slide, isMobile && styles.slideMobile]}>
      {hasPhoto ? (
        <SmartImage
          source={photo}
          alt={banner.imageAlt}
          contentFit="cover"
          priority="high"
          style={styles.photo}
        />
      ) : null}
      <View style={[styles.copy, isMobile && styles.copyMobile]}>
        <AppText variant={isMobile ? 'heading1' : 'display'} role="heading" aria-level={2}>
          {banner.title}
        </AppText>
        {banner.subtitle ? (
          <AppText
            variant={isMobile ? 'body' : 'heading3'}
            color="textSecondary"
            uppercase
            style={styles.subtitle}
          >
            {banner.subtitle}
          </AppText>
        ) : null}
        <View style={styles.cta}>
          <Button
            label={banner.buttonLabel}
            icon={ChevronRightCircle}
            onPress={() => router.push(href)}
          />
        </View>
      </View>
      {hasProduct && !isMobile ? (
        <SmartImage
          source={banner.productImage}
          alt={banner.imageAlt}
          priority="high"
          style={styles.product}
        />
      ) : null}
    </View>
  );
}

export function HeroCarousel({ banners, autoplay = true }: HeroCarouselProps) {
  const { isMobile } = useBreakpoint();
  const isReducedMotion = useReducedMotion();
  const [index, setIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);
  const count = banners.length;

  const goTo = useCallback((next: number) => setIndex((next + count) % count), [count]);

  useEffect(() => {
    if (!autoplay || isReducedMotion || isPaused || count < 2) return undefined;
    const timer = setInterval(
      () => setIndex((current) => (current + 1) % count),
      AUTOPLAY_INTERVAL_IN_MS,
    );
    return () => clearInterval(timer);
  }, [autoplay, isReducedMotion, isPaused, count]);

  const banner = banners[Math.min(index, count - 1)];
  if (!banner) return null;

  const handleTouchEnd = (event: GestureResponderEvent) => {
    const startX = touchStartX.current;
    touchStartX.current = null;
    if (startX === null) return;
    const deltaX = event.nativeEvent.pageX - startX;
    if (Math.abs(deltaX) >= SWIPE_THRESHOLD_IN_PX) goTo(index + (deltaX < 0 ? 1 : -1));
  };

  return (
    <View
      style={styles.wrapper}
      role="region"
      aria-roledescription="carrossel"
      aria-label="Destaques"
      onPointerEnter={() => setIsPaused(true)}
      onPointerLeave={() => setIsPaused(false)}
      onTouchStart={(event) => {
        setIsPaused(true);
        touchStartX.current = event.nativeEvent.pageX;
      }}
      onTouchEnd={handleTouchEnd}
    >
      <Container>
        <View aria-live={isPaused ? 'polite' : 'off'} aria-label={`Slide ${index + 1} de ${count}`}>
          <HeroSlide banner={banner} isMobile={isMobile} />
        </View>
        {count > 1 ? (
          <View style={styles.controls}>
            {!isMobile ? (
              <IconButton
                icon={ChevronLeft}
                variant="outlined"
                accessibilityLabel="Destaque anterior"
                onPress={() => goTo(index - 1)}
                onFocus={() => setIsPaused(true)}
              />
            ) : null}
            <View style={styles.dots}>
              {banners.map((item, dotIndex) => (
                <Pressable
                  key={item.id}
                  accessibilityRole="button"
                  accessibilityLabel={`Ir para o destaque ${dotIndex + 1}: ${item.title}`}
                  accessibilityState={{ selected: dotIndex === index }}
                  onPress={() => goTo(dotIndex)}
                  onFocus={() => setIsPaused(true)}
                  hitSlop={10}
                  style={[styles.dot, dotIndex === index && styles.dotActive]}
                />
              ))}
            </View>
            {!isMobile ? (
              <IconButton
                icon={ChevronRight}
                variant="outlined"
                accessibilityLabel="Próximo destaque"
                onPress={() => goTo(index + 1)}
                onFocus={() => setIsPaused(true)}
              />
            ) : null}
          </View>
        ) : null}
      </Container>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { backgroundColor: colors.surface, paddingBottom: spacing.md },
  slide: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 300,
    gap: spacing.xl,
    overflow: 'hidden',
  },
  slideMobile: { minHeight: 240, flexDirection: 'column', alignItems: 'stretch', gap: spacing.md },
  photo: {
    flex: 1,
    alignSelf: 'stretch',
    minHeight: 240,
    borderRadius: radius.md,
    overflow: 'hidden',
  },
  copy: { flex: 1.2, alignItems: 'center', gap: spacing.lg, paddingVertical: spacing.xxl },
  copyMobile: { paddingVertical: spacing.xl, paddingHorizontal: spacing.sm },
  subtitle: { textAlign: 'center', maxWidth: 520 },
  product: { width: 260, height: 260 },
  cta: { alignItems: 'center' },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.lg,
  },
  dots: { flexDirection: 'row', gap: spacing.sm, alignItems: 'center' },
  dot: { width: 10, height: 10, borderRadius: radius.pill, backgroundColor: colors.borderStrong },
  dotActive: { backgroundColor: colors.dark, width: 24 },
});
