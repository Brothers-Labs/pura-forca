import { StyleSheet, View } from 'react-native';

import { colors, radius, spacing, type ColorToken } from '@/shared/theme';

import { AppText } from './app-text';

export type BadgeTone = 'neutral' | 'success' | 'warning' | 'danger' | 'info' | 'dark';

const toneStyles: Readonly<Record<BadgeTone, { background: string; text: ColorToken }>> = {
  neutral: { background: colors.surface, text: 'textPrimary' },
  success: { background: colors.successSurface, text: 'success' },
  warning: { background: colors.warningSurface, text: 'warning' },
  danger: { background: colors.dangerSurface, text: 'danger' },
  info: { background: colors.infoSurface, text: 'info' },
  dark: { background: colors.dark, text: 'textInverse' },
};

/** Text label (never color-only) for statuses such as stock and order state. */
export function Badge({ label, tone = 'neutral' }: { label: string; tone?: BadgeTone }) {
  const palette = toneStyles[tone];
  return (
    <View style={[styles.badge, { backgroundColor: palette.background }]}>
      <AppText variant="caption" color={palette.text} style={styles.text}>
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xxs,
    borderRadius: radius.sm,
  },
  text: { fontWeight: '600' },
});
