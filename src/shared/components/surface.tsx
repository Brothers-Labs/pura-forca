import type { PropsWithChildren } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors, radius, spacing } from '@/shared/theme';

import { AppText } from './app-text';

/** Bordered white panel used for forms, summaries and account sections. */
export function Surface({
  title,
  children,
  style,
}: PropsWithChildren<{ title?: string; style?: StyleProp<ViewStyle> }>) {
  return (
    <View style={[styles.surface, style]}>
      {title ? (
        <AppText variant="heading3" role="heading" aria-level={2}>
          {title}
        </AppText>
      ) : null}
      {children}
    </View>
  );
}

export function Divider() {
  return <View style={styles.divider} />;
}

export function SummaryRow({
  label,
  value,
  isEmphasized = false,
  testID,
}: {
  label: string;
  value: string;
  isEmphasized?: boolean;
  testID?: string;
}) {
  return (
    <View style={styles.summaryRow}>
      <AppText
        variant={isEmphasized ? 'bodyStrong' : 'small'}
        color={isEmphasized ? 'textPrimary' : 'textSecondary'}
      >
        {label}
      </AppText>
      <AppText variant={isEmphasized ? 'price' : 'small'} testID={testID}>
        {value}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  surface: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.xl,
    gap: spacing.lg,
  },
  divider: { height: 1, backgroundColor: colors.border },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.md,
  },
});
