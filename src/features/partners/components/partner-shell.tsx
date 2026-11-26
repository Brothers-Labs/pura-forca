import { Link, usePathname, type Href } from 'expo-router';
import type { PropsWithChildren } from 'react';
import { StyleSheet, View } from 'react-native';

import { RequireAuth } from '@/features/auth/components/require-auth';
import { StoreScreen } from '@/features/store/components/store-screen';
import { AppText } from '@/shared/components/app-text';
import { Seo } from '@/shared/components/seo';
import { colors, radius, spacing } from '@/shared/theme';

import { usePartnerProfile } from '../hooks/use-partner';

const partnerLinks: readonly { href: Href; label: string }[] = [
  { href: '/parceiros/painel', label: 'Painel' },
  { href: '/parceiros/painel/cupons', label: 'Cupons' },
  { href: '/parceiros/painel/comissoes', label: 'Comissões' },
  { href: '/parceiros/painel/extrato', label: 'Extrato e carteira' },
  { href: '/parceiros/painel/beneficios', label: 'Modalidade de benefício' },
];

function PartnerNavigation() {
  const pathname = usePathname();
  return (
    <View style={styles.nav} role="navigation" aria-label="Portal do parceiro">
      {partnerLinks.map((link) => {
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
    </View>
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

export function PartnerShell({ title, path, children }: PropsWithChildren<{ title: string; path: string }>) {
  return (
    <StoreScreen>
      <Seo title={`${title} | Portal do parceiro`} description={title} path={path} noIndex />
      <RequireAuth roles={['partner']}>
        <PartnerHeading title={title} />
        <PartnerNavigation />
        <View style={styles.content}>{children}</View>
      </RequireAuth>
    </StoreScreen>
  );
}

const styles = StyleSheet.create({
  heading: { gap: spacing.xxs },
  nav: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  navItem: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: radius.md, minHeight: 40, justifyContent: 'center' },
  navItemActive: { backgroundColor: colors.dark },
  content: { gap: spacing.lg },
});
