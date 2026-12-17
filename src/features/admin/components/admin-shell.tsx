import { LogOut } from 'lucide-react-native';
import { useEffect, useRef, type PropsWithChildren } from 'react';
import { ScrollView, StyleSheet, View, type ScrollViewInstance } from 'react-native';

import { RequireAuth } from '@/features/auth/components/require-auth';
import { useLogout, useSession } from '@/features/auth/hooks/use-auth';
import { useDependencies } from '@/core/providers/dependencies-context';
import { BrandLogo } from '@/features/store/components/brand-logo';
import { AppText } from '@/shared/components/app-text';
import { Container } from '@/shared/components/container';
import { Seo } from '@/shared/components/seo';
import { SideNavigation } from '@/shared/components/side-navigation';
import { ToastHost } from '@/shared/components/toast';
import { useBreakpoint } from '@/shared/hooks/use-breakpoint';
import { colors, spacing } from '@/shared/theme';

import { useAdminNavigationGroups } from '../hooks/use-admin-navigation';

function AdminNavigation() {
  const { user } = useSession();
  const logout = useLogout();
  const groups = useAdminNavigationGroups();
  return (
    <SideNavigation
      ariaLabel="Administração"
      header={{ title: user?.name ?? 'Administração', subtitle: user?.email }}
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

interface AdminShellProps {
  readonly title: string;
  /**
   * Identifies the panel opened above the list (an edit form, order details). The list can be
   * long, so whenever a panel opens the page scrolls back to the top to show it.
   */
  readonly openPanelKey?: string | null;
}

export function AdminShell({
  title,
  openPanelKey = null,
  children,
}: PropsWithChildren<AdminShellProps>) {
  const { isDesktop } = useBreakpoint();
  const { isMockMode } = useDependencies();
  const scrollRef = useRef<ScrollViewInstance>(null);

  useEffect(() => {
    if (openPanelKey === null) return;
    // Instant: a smooth scroll is cancelled by the browser's scroll anchoring while the panel
    // above the viewport grows (reference options load after it opens).
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  }, [openPanelKey]);

  return (
    <View style={styles.root}>
      <Seo title={`${title} | Administração`} description={title} path="/admin" noIndex />
      <View style={styles.topBar}>
        <Container isFluid style={styles.topRow}>
          <BrandLogo height={36} />
          <AppText variant="label" color="textInverse">
            Administração
          </AppText>
        </Container>
      </View>
      <ScrollView ref={scrollRef} contentContainerStyle={styles.scroll}>
        <Container isFluid style={[styles.layout, isDesktop && styles.layoutDesktop]}>
          <RequireAuth roles={['admin']}>
            <View style={isDesktop ? styles.sidebar : undefined}>
              <AdminNavigation />
            </View>
            <View style={styles.content}>
              <AppText variant="heading1" role="heading" aria-level={1}>
                {title}
              </AppText>
              {isMockMode ? (
                <AppText variant="caption" color="textSecondary">
                  Modo demonstrativo: alterações ficam salvas apenas neste navegador e a proteção
                  desta área não representa segurança real. Em produção, toda permissão é verificada
                  no backend.
                </AppText>
              ) : null}
              {children}
            </View>
          </RequireAuth>
        </Container>
      </ScrollView>
      <ToastHost />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.backgroundSecondary },
  topBar: { backgroundColor: colors.dark, paddingVertical: spacing.sm },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  scroll: { paddingVertical: spacing.xl },
  layout: { gap: spacing.xl },
  layoutDesktop: { flexDirection: 'row', alignItems: 'flex-start' },
  sidebar: { width: 240 },
  content: { flex: 1, gap: spacing.lg, minWidth: 0 },
});
