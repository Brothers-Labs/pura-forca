import { Link, usePathname, type Href } from 'expo-router';
import type { PropsWithChildren } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { RequireAuth } from '@/features/auth/components/require-auth';
import { useDependencies } from '@/core/providers/dependencies-context';
import { BrandLogo } from '@/features/store/components/brand-logo';
import { AppText } from '@/shared/components/app-text';
import { Container } from '@/shared/components/container';
import { Seo } from '@/shared/components/seo';
import { ToastHost } from '@/shared/components/toast';
import { useBreakpoint } from '@/shared/hooks/use-breakpoint';
import { colors, radius, spacing } from '@/shared/theme';

const adminLinks: readonly { href: Href; label: string }[] = [
  { href: '/admin', label: 'Dashboard' },
  { href: '/admin/produtos', label: 'Produtos' },
  { href: '/admin/estoque', label: 'Estoque' },
  { href: '/admin/categorias', label: 'Categorias' },
  { href: '/admin/marcas', label: 'Marcas' },
  { href: '/admin/fabricantes', label: 'Fabricantes' },
  { href: '/admin/pedidos', label: 'Pedidos' },
  { href: '/admin/clientes', label: 'Clientes' },
  { href: '/admin/cupons', label: 'Cupons' },
  { href: '/admin/promocoes', label: 'Promoções' },
  { href: '/admin/parceiros', label: 'Parceiros' },
  { href: '/admin/comissoes', label: 'Comissões' },
  { href: '/admin/banners', label: 'Banners' },
  { href: '/admin/home', label: 'Seções da Home' },
  { href: '/admin/beneficios', label: 'Benefícios' },
  { href: '/admin/whatsapp', label: 'WhatsApp' },
  { href: '/admin/configuracoes', label: 'Configurações' },
];

function AdminNavigation() {
  const pathname = usePathname();
  return (
    <View style={styles.nav} role="navigation" aria-label="Administração">
      {adminLinks.map((link) => {
        const isActive = pathname === link.href;
        return (
          <Link key={String(link.href)} href={link.href} aria-current={isActive ? 'page' : undefined}>
            <View style={[styles.navItem, isActive && styles.navItemActive]}>
              <AppText variant="small" color={isActive ? 'textInverse' : 'textPrimary'}>
                {link.label}
              </AppText>
            </View>
          </Link>
        );
      })}
      <Link href="/">
        <View style={styles.navItem}>
          <AppText variant="small" color="textSecondary">
            Voltar à loja
          </AppText>
        </View>
      </Link>
    </View>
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
                  Modo demonstrativo: alterações ficam salvas apenas neste navegador e a proteção desta área não
                  representa segurança real. Em produção, toda permissão é verificada no backend.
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
  sidebar: { width: 220 },
  content: { flex: 1, gap: spacing.lg, minWidth: 0 },
  nav: { gap: spacing.xxs, flexDirection: 'row', flexWrap: 'wrap' },
  navItem: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: radius.md, minHeight: 40, justifyContent: 'center' },
  navItemActive: { backgroundColor: colors.dark },
});
