import { Handshake, LogOut } from 'lucide-react-native';
import type { PropsWithChildren } from 'react';
import { StyleSheet, View } from 'react-native';

import { isRouteAvailable } from '@/core/config/backend-capabilities';
import { useDependencies } from '@/core/providers/dependencies-context';
import { useAdminNavigationGroups } from '@/features/admin/hooks/use-admin-navigation';
import { RequireAuth } from '@/features/auth/components/require-auth';
import { useLogout, useSession } from '@/features/auth/hooks/use-auth';
import { StoreScreen } from '@/features/store/components/store-screen';
import { AppText } from '@/shared/components/app-text';
import { Seo } from '@/shared/components/seo';
import { SideNavigation, type SideNavigationGroup } from '@/shared/components/side-navigation';
import { useBreakpoint } from '@/shared/hooks/use-breakpoint';
import { filterNavigationGroups } from '@/shared/utils/navigation-groups';
import { spacing } from '@/shared/theme';

import { accountNavigationGroup } from './account-navigation';

const partnerAccessGroup: SideNavigationGroup = {
  title: 'Acessos',
  items: [{ href: '/parceiros/painel', label: 'Portal do parceiro', icon: Handshake }],
};

/**
 * Administrators get the same menu as in the admin area, so both areas feel like one. Pages the
 * data source does not back yet are left out.
 */
function useAccountNavigationGroups(): readonly SideNavigationGroup[] {
  const { capabilities } = useDependencies();
  const { hasRole } = useSession();
  const adminGroups = useAdminNavigationGroups();
  if (hasRole('admin')) return adminGroups;
  const groups = hasRole('partner')
    ? [accountNavigationGroup, partnerAccessGroup]
    : [accountNavigationGroup];
  return filterNavigationGroups(groups, (href) => isRouteAvailable(capabilities, href));
}

function AccountNavigation() {
  const { user } = useSession();
  const logout = useLogout();
  const groups = useAccountNavigationGroups();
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
