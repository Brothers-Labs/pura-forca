import {
  Award,
  Boxes,
  Coins,
  Factory,
  FolderTree,
  Handshake,
  Image,
  LayoutDashboard,
  LayoutTemplate,
  LogOut,
  MessageCircle,
  MessageSquareText,
  Package,
  Percent,
  Settings,
  ShoppingBag,
  Store,
  Tag,
  TicketPercent,
  Users,
} from 'lucide-react-native';
import type { PropsWithChildren } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { RequireAuth } from '@/features/auth/components/require-auth';
import { useLogout, useSession } from '@/features/auth/hooks/use-auth';
import { useDependencies } from '@/core/providers/dependencies-context';
import { BrandLogo } from '@/features/store/components/brand-logo';
import { AppText } from '@/shared/components/app-text';
import { Container } from '@/shared/components/container';
import { Seo } from '@/shared/components/seo';
import { SideNavigation, type SideNavigationGroup } from '@/shared/components/side-navigation';
import { ToastHost } from '@/shared/components/toast';
import { useBreakpoint } from '@/shared/hooks/use-breakpoint';
import { colors, spacing } from '@/shared/theme';

const adminGroups: readonly SideNavigationGroup[] = [
  {
    items: [{ href: '/admin', label: 'Dashboard', icon: LayoutDashboard }],
  },
  {
    title: 'Catálogo',
    items: [
      { href: '/admin/produtos', label: 'Produtos', icon: Package },
      { href: '/admin/estoque', label: 'Estoque', icon: Boxes },
      { href: '/admin/categorias', label: 'Categorias', icon: FolderTree },
      { href: '/admin/marcas', label: 'Marcas', icon: Tag },
      { href: '/admin/fabricantes', label: 'Fabricantes', icon: Factory },
    ],
  },
  {
    title: 'Vendas',
    items: [
      { href: '/admin/pedidos', label: 'Pedidos', icon: ShoppingBag },
      { href: '/admin/pedidos-whatsapp', label: 'Pedidos WhatsApp', icon: MessageSquareText },
      { href: '/admin/clientes', label: 'Clientes', icon: Users },
      { href: '/admin/cupons', label: 'Cupons', icon: TicketPercent },
      { href: '/admin/promocoes', label: 'Promoções', icon: Percent },
      { href: '/admin/whatsapp', label: 'WhatsApp', icon: MessageCircle },
    ],
  },
  {
    title: 'Parceiros',
    items: [
      { href: '/admin/parceiros', label: 'Parceiros', icon: Handshake },
      { href: '/admin/comissoes', label: 'Comissões', icon: Coins },
    ],
  },
  {
    title: 'Conteúdo da loja',
    items: [
      { href: '/admin/banners', label: 'Banners', icon: Image },
      { href: '/admin/home', label: 'Seções da Home', icon: LayoutTemplate },
      { href: '/admin/beneficios', label: 'Benefícios', icon: Award },
    ],
  },
  {
    title: 'Sistema',
    items: [
      { href: '/admin/configuracoes', label: 'Configurações', icon: Settings },
      { href: '/', label: 'Voltar à loja', icon: Store },
    ],
  },
];

function AdminNavigation() {
  const { user } = useSession();
  const logout = useLogout();
  return (
    <SideNavigation
      ariaLabel="Administração"
      header={{ title: user?.name ?? 'Administração', subtitle: user?.email }}
      groups={adminGroups}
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

export function AdminShell({ title, children }: PropsWithChildren<{ title: string }>) {
  const { isDesktop } = useBreakpoint();
  const { isMockMode } = useDependencies();
  return (
    <View style={styles.root}>
      <Seo title={`${title} | Administração`} description={title} path="/admin" noIndex />
      <View style={styles.topBar}>
        <Container style={styles.topRow}>
          <BrandLogo height={36} />
          <AppText variant="label" color="textInverse">
            Administração
          </AppText>
        </Container>
      </View>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Container style={[styles.layout, isDesktop && styles.layoutDesktop]}>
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
