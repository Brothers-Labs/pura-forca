import { Link, usePathname, type Href } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';

import { useCategoryTree } from '@/features/catalog/hooks/use-catalog';
import { AppText } from '@/shared/components/app-text';
import { Container } from '@/shared/components/container';
import { useBreakpoint } from '@/shared/hooks/use-breakpoint';
import { useInteractionState } from '@/shared/hooks/use-interaction-state';
import { colors, spacing } from '@/shared/theme';

function MenuLink({ href, label, isActive }: { href: Href; label: string; isActive: boolean }) {
  const { isHovered, handlers } = useInteractionState();
  return (
    <Link href={href} {...handlers} aria-current={isActive ? 'page' : undefined}>
      <View style={[styles.item, (isActive || isHovered) && styles.itemActive]}>
        <AppText variant="nav">{label}</AppText>
      </View>
    </Link>
  );
}

export function CategoryMenu() {
  const { data: tree } = useCategoryTree();
  const pathname = usePathname();
  const { isDesktop } = useBreakpoint();
  const items = [
    { key: 'all', href: '/produtos' as Href, label: 'Todos', isActive: pathname === '/produtos' },
    ...(tree?.menu ?? []).map((category) => ({
      key: category.id,
      href: `/categorias/${category.slug}` as Href,
      label: category.name,
      isActive: pathname === `/categorias/${category.slug}`,
    })),
  ];

  const links = items.map((item) => (
    <MenuLink key={item.key} href={item.href} label={item.label} isActive={item.isActive} />
  ));

  return (
    <View style={styles.bar} role="navigation" aria-label="Categorias">
      <Container>
        {isDesktop ? (
          <View style={styles.desktopRow}>{links}</View>
        ) : (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.scrollRow}
          >
            {links}
          </ScrollView>
        )}
      </Container>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: colors.border,
  },
  desktopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  scrollRow: { gap: spacing.xs },
  item: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  itemActive: { borderBottomColor: colors.textPrimary },
});
