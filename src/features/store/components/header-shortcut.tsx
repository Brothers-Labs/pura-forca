import { Link, type Href } from 'expo-router';
import type { ComponentType } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/shared/components/app-text';
import type { IconComponentProps } from '@/shared/components/button';
import { useInteractionState } from '@/shared/hooks/use-interaction-state';
import { colors, radius, spacing } from '@/shared/theme';

export function CountBadge({ count }: { count: number }) {
  if (count <= 0) return null;
  return (
    <View style={styles.countBadge}>
      <AppText variant="caption" color="textInverse" style={styles.countText}>
        {count > 99 ? '99+' : count}
      </AppText>
    </View>
  );
}

interface HeaderShortcutProps {
  readonly href: Href;
  readonly label: string;
  readonly icon: ComponentType<IconComponentProps>;
  readonly count?: number;
  readonly showLabel: boolean;
  readonly testID?: string;
}

export function HeaderShortcut({
  href,
  label,
  icon: Icon,
  count = 0,
  showLabel,
  testID,
}: HeaderShortcutProps) {
  const { isHovered, handlers } = useInteractionState();
  const accessibleLabel =
    count > 0 ? `${label}, ${count} ${count === 1 ? 'item' : 'itens'}` : label;
  return (
    <Link href={href} accessibilityLabel={accessibleLabel} testID={testID} {...handlers}>
      <View style={[styles.shortcut, isHovered && styles.hovered]}>
        <View>
          <Icon size={24} color={colors.textInverse} strokeWidth={1.5} />
          <View style={styles.badgeAnchor}>
            <CountBadge count={count} />
          </View>
        </View>
        {showLabel ? (
          <AppText variant="caption" color="textInverse">
            {label}
          </AppText>
        ) : null}
      </View>
    </Link>
  );
}

const styles = StyleSheet.create({
  shortcut: {
    alignItems: 'center',
    gap: spacing.xxs,
    minWidth: 44,
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
    borderRadius: radius.md,
  },
  hovered: { backgroundColor: 'rgba(255, 255, 255, 0.1)' },
  badgeAnchor: { position: 'absolute', top: -6, right: -10 },
  countBadge: {
    minWidth: 18,
    height: 18,
    borderRadius: radius.pill,
    backgroundColor: colors.brandRed,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  countText: { fontSize: 11, lineHeight: 14, fontWeight: '700' },
});
