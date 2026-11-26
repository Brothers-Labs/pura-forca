import { Link, usePathname, type Href } from 'expo-router';
import type { PropsWithChildren } from 'react';
import { StyleSheet, View } from 'react-native';

import { RequireAuth } from '@/features/auth/components/require-auth';
import { useLogout, useSession } from '@/features/auth/hooks/use-auth';
import { StoreScreen } from '@/features/store/components/store-screen';
import { AppText } from '@/shared/components/app-text';
import { Button } from '@/shared/components/button';
import { Seo } from '@/shared/components/seo';
import { useBreakpoint } from '@/shared/hooks/use-breakpoint';
import { colors, radius, spacing } from '@/shared/theme';

const accountLinks: readonly { href: Href; label: string }[] = [
  { href: '/minha-conta', label: 'Dados pessoais' },
  { href: '/minha-conta/enderecos', label: 'Endereços' },
  { href: '/minha-conta/pedidos', label: 'Meus pedidos' },
  { href: '/favoritos', label: 'Favoritos' },
  { href: '/minha-conta/seguranca', label: 'Segurança' },
];

function AccountNavigation() {
  const pathname = usePathname();
  const { hasRole } = useSession();
  const logout = useLogout();
  const links = [
    ...accountLinks,
    ...(hasRole('partner')
      ? [{ href: '/parceiros/painel' as Href, label: 'Portal do parceiro' }]
      : []),
    ...(hasRole('admin') ? [{ href: '/admin' as Href, label: 'Administração' }] : []),
  ];
  return (
    <View style={styles.nav} role="navigation" aria-label="Minha conta">
      {links.map((link) => {
        const isActive = pathname === link.href;
        return (
          <Link
            key={String(link.href)}
            href={link.href}
            aria-current={isActive ? 'page' : undefined}
          >
            <View style={[styles.navItem, isActive && styles.navItemActive]}>
              <AppText variant="small" color={isActive ? 'textInverse' : 'textPrimary'}>
                {link.label}
              </AppText>
            </View>
          </Link>
        );
      })}
      <Button
        label="Sair"
        variant="ghost"
        size="sm"
        isLoading={logout.isPending}
        onPress={() => logout.mutate()}
        testID="logout"
      />
    </View>
  );
}

export function AccountShell({
  title,
  path,
  children,
}: PropsWithChildren<{ title: string; path: string }>) {
  const { isDesktop } = useBreakpoint();
  return (
    <StoreScreen>
      <Seo title={`${title} | Pura Força`} description={title} path={path} noIndex />
      <RequireAuth>
        <View style={[styles.layout, isDesktop && styles.layoutDesktop]}>
          <View style={isDesktop ? styles.sidebar : undefined}>
            <AccountNavigation />
          </View>
          <View style={styles.content}>
            <AppText variant="heading1" role="heading" aria-level={1}>
              {title}
            </AppText>
            {children}
          </View>
        </View>
      </RequireAuth>
    </StoreScreen>
  );
}

const styles = StyleSheet.create({
  layout: { gap: spacing.xl },
  layoutDesktop: { flexDirection: 'row', alignItems: 'flex-start' },
  sidebar: { width: 240 },
  content: { flex: 1, gap: spacing.lg, minWidth: 0 },
  nav: { gap: spacing.xs, flexDirection: 'row', flexWrap: 'wrap' },
  navItem: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    minHeight: 40,
    justifyContent: 'center',
  },
  navItemActive: { backgroundColor: colors.dark },
});
