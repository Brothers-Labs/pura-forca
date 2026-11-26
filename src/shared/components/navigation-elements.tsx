import { Link, type Href } from 'expo-router';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { Fragment } from 'react';
import { StyleSheet, View } from 'react-native';

import { colors, spacing } from '@/shared/theme';
import { buildSiteUrl } from '@/shared/utils/site-url';
import { buildBreadcrumbList } from '@/shared/utils/structured-data';

import { AppText } from './app-text';
import { IconButton } from './icon-button';
import { JsonLd } from './seo';

export interface BreadcrumbItem {
  readonly label: string;
  readonly href?: Href;
}

function toBreadcrumbUrl(item: BreadcrumbItem, isLast: boolean): string | null {
  return !isLast && typeof item.href === 'string' ? buildSiteUrl(item.href) : null;
}

/** Visible trail plus the matching BreadcrumbList, so both always describe the same path. */
export function Breadcrumb({ items }: { items: readonly BreadcrumbItem[] }) {
  return (
    <View style={styles.breadcrumb} role="navigation" aria-label="Você está em">
      <JsonLd
        data={buildBreadcrumbList(
          items.map((item, index) => ({
            label: item.label,
            url: toBreadcrumbUrl(item, index === items.length - 1),
          })),
        )}
      />
      {items.map((item, index) => {
        const isLast = index === items.length - 1;
        return (
          <Fragment key={`${item.label}-${index}`}>
            {item.href && !isLast ? (
              <Link href={item.href}>
                <AppText variant="small" color="textSecondary" style={styles.link}>
                  {item.label}
                </AppText>
              </Link>
            ) : (
              <AppText
                variant="small"
                color="textPrimary"
                aria-current={isLast ? 'page' : undefined}
              >
                {item.label}
              </AppText>
            )}
            {!isLast ? <ChevronRight size={14} color={colors.textMuted} /> : null}
          </Fragment>
        );
      })}
    </View>
  );
}

export function SectionHeader({
  title,
  actionLabel,
  actionHref,
}: {
  title: string;
  actionLabel?: string;
  actionHref?: Href | null;
}) {
  return (
    <View style={styles.sectionHeader}>
      <AppText variant="heading2" role="heading" aria-level={2}>
        {title}
      </AppText>
      {actionLabel && actionHref ? (
        <Link href={actionHref} accessibilityLabel={`${actionLabel}: ${title}`}>
          <View style={styles.sectionAction}>
            <AppText variant="small">{actionLabel}</AppText>
            <ChevronRight size={16} color={colors.textPrimary} />
          </View>
        </Link>
      ) : null}
    </View>
  );
}

export interface PaginationProps {
  readonly page: number;
  readonly totalPages: number;
  readonly onChange: (page: number) => void;
}

export function Pagination({ page, totalPages, onChange }: PaginationProps) {
  if (totalPages <= 1) return null;
  return (
    <View style={styles.pagination} role="navigation" aria-label="Paginação">
      <IconButton
        icon={ChevronLeft}
        variant="outlined"
        accessibilityLabel="Página anterior"
        disabled={page <= 1}
        onPress={() => onChange(page - 1)}
      />
      <AppText variant="small" accessibilityLiveRegion="polite">
        Página {page} de {totalPages}
      </AppText>
      <IconButton
        icon={ChevronRight}
        variant="outlined"
        accessibilityLabel="Próxima página"
        disabled={page >= totalPages}
        onPress={() => onChange(page + 1)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  breadcrumb: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.xs },
  link: { textDecorationLine: 'underline' },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  sectionAction: { flexDirection: 'row', alignItems: 'center', gap: spacing.xxs, minHeight: 44 },
  pagination: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.lg,
    paddingVertical: spacing.lg,
  },
});
