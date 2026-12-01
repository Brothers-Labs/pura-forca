import {
  Heart,
  Handshake,
  LayoutDashboard,
  LogOut,
  MapPin,
  Package,
  ShieldCheck,
  User,
} from 'lucide-react-native';
import type { PropsWithChildren } from 'react';
import { StyleSheet, View } from 'react-native';

import { RequireAuth } from '@/features/auth/components/require-auth';
import { useLogout, useSession } from '@/features/auth/hooks/use-auth';
import { StoreScreen } from '@/features/store/components/store-screen';
import { AppText } from '@/shared/components/app-text';
import { Seo } from '@/shared/components/seo';
import { SideNavigation, type SideNavigationGroup } from '@/shared/components/side-navigation';
import { useBreakpoint } from '@/shared/hooks/use-breakpoint';
import { spacing } from '@/shared/theme';

const accountGroup: SideNavigationGroup = {
  title: 'Minha conta',
  items: [
    { href: '/minha-conta', label: 'Dados pessoais', icon: User },
    { href: '/minha-conta/enderecos', label: 'Endereços', icon: MapPin },
    { href: '/minha-conta/pedidos', label: 'Meus pedidos', icon: Package },
    { href: '/favoritos', label: 'Favoritos', icon: Heart },
    { href: '/minha-conta/seguranca', label: 'Segurança', icon: ShieldCheck },
  ],
};

function AccountNavigation() {
  const { user, hasRole } = useSession();
  const logout = useLogout();
  const accessItems: SideNavigationGroup['items'] = [
    ...(hasRole('partner')
      ? [{ href: '/parceiros/painel' as const, label: 'Portal do parceiro', icon: Handshake }]
      : []),
    ...(hasRole('admin')
      ? [{ href: '/admin' as const, label: 'Administração', icon: LayoutDashboard }]
      : []),
  ];
  const groups =
    accessItems.length > 0
      ? [accountGroup, { title: 'Acessos', items: accessItems }]
      : [accountGroup];
  return (
    <SideNavigation
      ariaLabel="Minha conta"
      header={{ title: user?.name ?? 'Minha conta', subtitle: user?.email }}
      groups={groups}
      actions={[
        {
          label: 'Sair',
          icon: LogOut,
          isLoading: logout.isPending,
          onPress: () => logout.mutate(),
          testID: 'logout',
        },
      ]}
    />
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
  sidebar: { width: 264 },
  content: { flex: 1, gap: spacing.lg, minWidth: 0 },
});
