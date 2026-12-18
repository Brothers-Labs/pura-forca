import { Link, type Href } from 'expo-router';
import { ExternalLink, ShieldCheck } from 'lucide-react-native';
import { Linking, Pressable, StyleSheet, View } from 'react-native';

import { isRouteAvailable } from '@/core/config/backend-capabilities';
import { useDependencies } from '@/core/providers/dependencies-context';
import { useCategoryTree } from '@/features/catalog/hooks/use-catalog';
import { AppText } from '@/shared/components/app-text';
import { Container } from '@/shared/components/container';
import { useBreakpoint } from '@/shared/hooks/use-breakpoint';
import { colors, spacing } from '@/shared/theme';

import { useNavigation, useStoreSettings } from '../hooks/use-store';
import type { SocialNetwork } from '../models/store-settings.schema';
import { BrandLogo } from './brand-logo';
import { NewsletterForm } from './newsletter-form';

const socialLabels: Readonly<Record<SocialNetwork, string>> = {
  instagram: 'Instagram',
  facebook: 'Facebook',
  youtube: 'YouTube',
  tiktok: 'TikTok',
};

function FooterColumn({
  title,
  links,
}: {
  title: string;
  links: readonly { id: string; label: string; href: string }[];
}) {
  return (
    <View style={styles.column}>
      <AppText variant="label" color="textInverse" role="heading" aria-level={2}>
        {title}
      </AppText>
      {links.map((link) => (
        <Link key={link.id} href={link.href as Href}>
          <AppText variant="small" color="textInverseMuted" style={styles.link}>
            {link.label}
          </AppText>
        </Link>
      ))}
    </View>
  );
}

export function StoreFooter() {
  const { data: settings } = useStoreSettings();
  const { data: navigation } = useNavigation();
  const { data: tree } = useCategoryTree();
  const { isMobile } = useBreakpoint();
  const { capabilities } = useDependencies();

  // Links come from content, so pages of a feature the data source lacks are filtered here.
  const footerColumns = (navigation?.footerColumns ?? [])
    .map((column) => ({
      ...column,
      links: column.links.filter((link) => isRouteAvailable(capabilities, link.href)),
    }))
    .filter((column) => column.links.length > 0);

  const categoryLinks = (tree?.menu ?? []).map((category) => ({
    id: category.id,
    label: category.name,
    href: `/categorias/${category.slug}`,
  }));
  // Payment badges are paused while the store sells only through WhatsApp; see the footer below.
  // const paymentBadges = settings?.paymentBadges ?? [];
  const legal = settings?.legal;
  const legalLine = [legal?.companyName, legal?.cnpj ? `CNPJ ${legal.cnpj}` : null, legal?.address]
    .filter(Boolean)
    .join(' · ');

  return (
    <View style={styles.footer} role="contentinfo">
      <Container style={[styles.grid, isMobile && styles.gridMobile]}>
        <View style={[styles.brandColumn, isMobile && styles.fullWidth]}>
          <BrandLogo height={52} />
          {settings ? (
            <AppText variant="small" color="textInverse">
              {settings.slogan}
            </AppText>
          ) : null}
          <View style={styles.socials}>
            {(settings?.socialLinks ?? []).map((social) => (
              <Pressable
                key={social.network}
                accessibilityRole="link"
                accessibilityLabel={`Pura Força no ${socialLabels[social.network]} (abre em nova janela)`}
                onPress={() => void Linking.openURL(social.url)}
                style={styles.social}
              >
                <AppText variant="small" color="textInverse">
                  {socialLabels[social.network]}
                </AppText>
                <ExternalLink size={14} color={colors.textInverseMuted} />
              </Pressable>
            ))}
          </View>
        </View>
        {footerColumns.map((column) => (
          <FooterColumn key={column.id} title={column.title} links={column.links} />
        ))}
        <FooterColumn title="Categorias" links={categoryLinks} />
        <View style={[styles.newsletterColumn, isMobile && styles.fullWidth]}>
          {settings?.newsletterEnabled ? (
            <>
              <AppText variant="label" color="textInverse" role="heading" aria-level={2}>
                Receba nossas ofertas
              </AppText>
              <NewsletterForm />
            </>
          ) : null}
          {/*
            The card, Pix and boleto badges promise the online checkout, which is paused while the
            store sells only through WhatsApp. Restore this block (with `paymentBadges` above and
            the `badges` and `paymentBadge` styles) when it returns:
            {paymentBadges.length > 0 ? (
              <>
                <AppText variant="label" color="textInverse" role="heading" aria-level={2}>
                  Formas de pagamento
                </AppText>
                <View style={styles.badges}>
                  {paymentBadges.map((badge) => (
                    <View key={badge} style={styles.paymentBadge}>
                      <AppText variant="caption">{badge}</AppText>
                    </View>
                  ))}
                </View>
              </>
            ) : null}
          */}
        </View>
      </Container>
      <View style={styles.bottomBar}>
        <Container style={[styles.bottomRow, isMobile && styles.bottomRowMobile]}>
          <AppText variant="caption" color="textInverseMuted">
            © {new Date().getFullYear()} {settings?.name ?? 'Pura Força Suplementos'}. Todos os
            direitos reservados.
            {legalLine ? ` ${legalLine}` : ''}
          </AppText>
          <View style={styles.secure}>
            <ShieldCheck size={16} color={colors.textInverseMuted} />
            <AppText variant="caption" color="textInverseMuted">
              Site seguro
            </AppText>
          </View>
        </Container>
        {settings?.demoNotice ? (
          <Container>
            <AppText variant="caption" color="textInverseMuted" style={styles.demoNotice}>
              {settings.demoNotice}
            </AppText>
          </Container>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  footer: { backgroundColor: colors.brandBackground, marginTop: spacing.xxxl },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xxl, paddingVertical: spacing.xxl },
  gridMobile: { gap: spacing.xl },
  brandColumn: { gap: spacing.md, minWidth: 240, flexBasis: 240 },
  column: { gap: spacing.sm, minWidth: 140, flexGrow: 1, flexBasis: 140 },
  newsletterColumn: { gap: spacing.md, minWidth: 260, flexBasis: 300, flexGrow: 1 },
  fullWidth: { flexBasis: '100%' },
  link: { minHeight: 28, paddingVertical: 4 },
  socials: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  social: { flexDirection: 'row', alignItems: 'center', gap: spacing.xxs, minHeight: 44 },
  // badges: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  // paymentBadge: { // also restore the `radius` import
  //   backgroundColor: colors.background,
  //   borderRadius: radius.sm,
  //   paddingHorizontal: spacing.sm,
  //   paddingVertical: spacing.xxs,
  // },
  bottomBar: {
    borderTopWidth: 1,
    borderTopColor: colors.darkBorder,
    paddingVertical: spacing.md,
    gap: spacing.xs,
  },
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.md,
  },
  bottomRowMobile: { flexDirection: 'column', alignItems: 'flex-start' },
  secure: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  demoNotice: { fontStyle: 'italic' },
});
