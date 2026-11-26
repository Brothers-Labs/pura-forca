import type { ComponentType, ReactNode } from 'react';
import { Pressable, StyleSheet, View, type PressableProps } from 'react-native';

import { useInteractionState } from '@/shared/hooks/use-interaction-state';
import { colors, layout, radius } from '@/shared/theme';

import type { IconComponentProps } from './button';

export interface IconButtonProps extends Omit<PressableProps, 'children' | 'style'> {
  readonly icon: ComponentType<IconComponentProps>;
  readonly accessibilityLabel: string;
  readonly color?: string;
  readonly size?: number;
  readonly badge?: ReactNode;
  readonly variant?: 'plain' | 'outlined';
}

export function IconButton({
  icon: Icon,
  color = colors.textPrimary,
  size = 20,
  badge,
  variant = 'plain',
  ...props
}: IconButtonProps) {
  const { isHovered, isFocused, handlers } = useInteractionState();
  return (
    <Pressable
      {...props}
      {...handlers}
      accessibilityRole="button"
      hitSlop={4}
      style={({ pressed }) => [
        styles.base,
        variant === 'outlined' && styles.outlined,
        (isHovered || pressed) && styles.hovered,
        isFocused && styles.focused,
        props.disabled && styles.disabled,
      ]}
    >
      <Icon size={size} color={color} strokeWidth={1.6} />
      {badge ? <View style={styles.badge}>{badge}</View> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    width: layout.minTouchTarget,
    height: layout.minTouchTarget,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  outlined: { borderWidth: 1, borderColor: colors.border, backgroundColor: colors.background },
  hovered: { backgroundColor: 'rgba(0, 0, 0, 0.06)' },
  focused: { outlineColor: colors.focus, outlineWidth: 2, outlineStyle: 'solid' },
  disabled: { opacity: 0.4 },
  badge: { position: 'absolute', top: 2, right: 0 },
});
