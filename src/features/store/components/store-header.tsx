import { Headset, Heart, Menu, ShoppingCart, UserRound } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useCartStore } from '@/features/cart/store/cart.store';
import { countItems } from '@/features/cart/utils/cart-pricing';
import { useFavoritesStore } from '@/features/favorites/store/favorites.store';
import { SearchBar } from '@/features/search/components/search-bar';
import { Container } from '@/shared/components/container';
import { IconButton } from '@/shared/components/icon-button';
import { useBreakpoint } from '@/shared/hooks/use-breakpoint';
import { colors, spacing } from '@/shared/theme';

import { useNavigation } from '../hooks/use-store';
import { BrandLogo } from './brand-logo';
import { CategoryMenu } from './category-menu';
import { HeaderShortcut } from './header-shortcut';
import { MobileMenu } from './mobile-menu';
import { TopBar } from './top-bar';

const fallbackShortcuts = {
  support: '/atendimento',
  account: '/minha-conta',
  favorites: '/favoritos',
  cart: '/carrinho',
} as const;

export function StoreHeader() {
  const { isDesktop, isMobile } = useBreakpoint();
  const { data: navigation } = useNavigation();
  const cartCount = useCartStore((state) => countItems(state.items));
  const favoritesCount = useFavoritesStore((state) => state.favorites.length);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const shortcuts = navigation?.headerShortcuts ?? fallbackShortcuts;

  return (
    <View role="banner" style={styles.wrapper}>
      <TopBar />
      <View style={styles.header}>
        <Container style={styles.row}>
          {!isDesktop ? (
            <IconButton
              icon={Menu}
              color={colors.textInverse}
              accessibilityLabel="Abrir menu"
              onPress={() => setIsMenuOpen(true)}
            />
          ) : null}
          <BrandLogo height={isMobile ? 40 : 58} />
          {isDesktop ? (
            <View style={styles.search}>
              <SearchBar />
            </View>
          ) : (
            <View style={styles.spacer} />
          )}
          <View style={styles.shortcuts}>
            {isDesktop ? (
              <HeaderShortcut
                href={shortcuts.support}
                label="Atendimento"
                icon={Headset}
                showLabel
              />
            ) : null}
            {!isMobile ? (
              <HeaderShortcut
                href={shortcuts.account}
                label="Minha conta"
                icon={UserRound}
                showLabel={isDesktop}
              />
            ) : null}
            {!isMobile ? (
              <HeaderShortcut
                href={shortcuts.favorites}
                label="Favoritos"
                icon={Heart}
                count={favoritesCount}
                showLabel={isDesktop}
              />
            ) : null}
            <HeaderShortcut
              href={shortcuts.cart}
              label="Carrinho"
              icon={ShoppingCart}
              count={cartCount}
              showLabel={isDesktop}
              testID="header-cart"
            />
          </View>
        </Container>
        {!isDesktop ? (
          <Container style={styles.mobileSearch}>
            <SearchBar />
          </Container>
        ) : null}
      </View>
      <CategoryMenu />
      <MobileMenu isVisible={isMenuOpen} onClose={() => setIsMenuOpen(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { zIndex: 10 },
  // Same black as the logo artwork, so the logo blends into the header.
  header: { backgroundColor: colors.brandBackground, paddingVertical: spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg, minHeight: 64 },
  search: { flex: 1, maxWidth: 520, marginHorizontal: 'auto' },
  spacer: { flex: 1 },
  shortcuts: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  mobileSearch: { paddingTop: spacing.sm, paddingBottom: spacing.xs },
});
