import type { ComponentType } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View, type PressableProps } from 'react-native';

import { useInteractionState } from '@/shared/hooks/use-interaction-state';
import { colors, layout, radius, spacing, typography } from '@/shared/theme';

import { AppText } from './app-text';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'whatsapp';
type ButtonSize = 'sm' | 'md';

export interface IconComponentProps {
  readonly size?: number;
  readonly color?: string;
  readonly strokeWidth?: number;
}

export interface ButtonProps extends Omit<PressableProps, 'children' | 'style'> {
  readonly label: string;
  readonly variant?: ButtonVariant;
  readonly size?: ButtonSize;
  readonly isLoading?: boolean;
  readonly fullWidth?: boolean;
  readonly icon?: ComponentType<IconComponentProps>;
  readonly testID?: string;
}

const variantStyles: Readonly<
  Record<ButtonVariant, { background: string; hover: string; text: string; border: string }>
> = {
  primary: {
    background: colors.dark,
    hover: '#000000',
    text: colors.textInverse,
    border: colors.dark,
  },
  secondary: {
    background: colors.background,
    hover: colors.backgroundSecondary,
    text: colors.textPrimary,
    border: colors.borderStrong,
  },
  ghost: {
    background: 'transparent',
    hover: colors.surface,
    text: colors.textPrimary,
    border: 'transparent',
  },
  danger: {
    background: colors.background,
    hover: colors.dangerSurface,
    text: colors.danger,
    border: colors.danger,
  },
  whatsapp: {
    background: colors.whatsapp,
    hover: colors.whatsappHover,
    // White on WhatsApp green fails WCAG contrast; dark text keeps the label readable.
    text: colors.textPrimary,
    border: colors.whatsapp,
  },
};

export function Button({
  label,
  variant = 'primary',
  size = 'md',
  isLoading = false,
  fullWidth = false,
  icon: Icon,
  disabled,
  accessibilityLabel,
  ...props
}: ButtonProps) {
  const { isHovered, isFocused, handlers } = useInteractionState();
  const palette = variantStyles[variant];
  const isDisabled = disabled === true || isLoading;

  return (
    <Pressable
      {...props}
      {...handlers}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: isDisabled, busy: isLoading }}
      style={({ pressed }) => [
        styles.base,
        size === 'sm' ? styles.small : styles.medium,
        {
          backgroundColor: isHovered || pressed ? palette.hover : palette.background,
          borderColor: palette.border,
        },
        fullWidth && styles.fullWidth,
        isDisabled && styles.disabled,
        isFocused && styles.focused,
      ]}
    >
      {isLoading ? (
        <ActivityIndicator size="small" color={palette.text} />
      ) : (
        <View style={styles.content}>
          {Icon ? (
            <Icon size={size === 'sm' ? 16 : 18} color={palette.text} strokeWidth={1.8} />
          ) : null}
          <AppText style={[typography.button, { color: palette.text }]} uppercase numberOfLines={1}>
            {label}
          </AppText>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: radius.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'flex-start',
  },
  small: { minHeight: 36, paddingHorizontal: spacing.lg },
  medium: { minHeight: layout.minTouchTarget, paddingHorizontal: spacing.xl },
  fullWidth: { alignSelf: 'stretch' },
  content: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  disabled: { opacity: 0.5 },
  focused: { outlineColor: colors.focus, outlineWidth: 2, outlineStyle: 'solid', outlineOffset: 2 },
});
