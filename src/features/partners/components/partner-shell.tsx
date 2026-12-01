import {
  Coins,
  Gift,
  LayoutDashboard,
  LogOut,
  Store,
  TicketPercent,
  User,
  Wallet,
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

import { usePartnerProfile } from '../hooks/use-partner';

const partnerGroups: readonly SideNavigationGroup[] = [
  {
    title: 'Portal do parceiro',
    items: [
      { href: '/parceiros/painel', label: 'Painel', icon: LayoutDashboard },
      { href: '/parceiros/painel/cupons', label: 'Cupons', icon: TicketPercent },
      { href: '/parceiros/painel/comissoes', label: 'Comissões', icon: Coins },
      { href: '/parceiros/painel/extrato', label: 'Extrato e carteira', icon: Wallet },
      { href: '/parceiros/painel/beneficios', label: 'Modalidade de benefício', icon: Gift },
    ],
  },
  {
    title: 'Atalhos',
    items: [
      { href: '/minha-conta', label: 'Minha conta', icon: User },
      { href: '/', label: 'Voltar à loja', icon: Store },
    ],
  },
];

function PartnerNavigation() {
  const { user } = useSession();
  const { data: partner } = usePartnerProfile();
  const logout = useLogout();
  return (
    <SideNavigation
      ariaLabel="Portal do parceiro"
      header={{ title: partner?.name ?? user?.name ?? 'Parceiro', subtitle: user?.email }}
      groups={partnerGroups}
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

function PartnerHeading({ title }: { title: string }) {
  const { data: partner } = usePartnerProfile();
  return (
    <View style={styles.heading}>
      <AppText variant="small" color="textSecondary">
        Portal do parceiro{partner ? ` · ${partner.name}` : ''}
      </AppText>
      <AppText variant="heading1" role="heading" aria-level={1}>
        {title}
      </AppText>
    </View>
  );
}

export function PartnerShell({
  title,
  path,
  children,
}: PropsWithChildren<{ title: string; path: string }>) {
  const { isDesktop } = useBreakpoint();
  return (
    <StoreScreen>
      <Seo title={`${title} | Portal do parceiro`} description={title} path={path} noIndex />
      <RequireAuth roles={['partner']}>
        <View style={[styles.layout, isDesktop && styles.layoutDesktop]}>
          <View style={isDesktop ? styles.sidebar : undefined}>
            <PartnerNavigation />
          </View>
          <View style={styles.content}>
            <PartnerHeading title={title} />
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
  heading: { gap: spacing.xxs },
  content: { flex: 1, gap: spacing.lg, minWidth: 0 },
});
