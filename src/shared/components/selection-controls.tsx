import { Check } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useInteractionState } from '@/shared/hooks/use-interaction-state';
import { colors, layout, radius, spacing } from '@/shared/theme';

import { AppText } from './app-text';

interface ToggleProps {
  readonly label: string;
  readonly isSelected: boolean;
  readonly onToggle: () => void;
  readonly description?: ReactNode;
  readonly isDisabled?: boolean;
  readonly testID?: string;
}

interface CheckboxProps extends ToggleProps {
  /** False for row selection in tables: the label is still announced, just not shown. */
  readonly isLabelVisible?: boolean;
}

export function Checkbox({
  label,
  isSelected,
  onToggle,
  description,
  isDisabled = false,
  isLabelVisible = true,
  testID,
}: CheckboxProps) {
  const { isFocused, handlers } = useInteractionState();
  return (
    <Pressable
      {...handlers}
      testID={testID}
      onPress={onToggle}
      disabled={isDisabled}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: isSelected, disabled: isDisabled }}
      accessibilityLabel={label}
      style={[styles.row, isFocused && styles.focused, isDisabled && styles.disabled]}
    >
      <View style={[styles.box, isSelected && styles.boxSelected]}>
        {isSelected ? <Check size={14} color={colors.textInverse} strokeWidth={3} /> : null}
      </View>
      {isLabelVisible ? (
        <View style={styles.labelColumn}>
          <AppText variant="small">{label}</AppText>
          {description}
        </View>
      ) : null}
    </Pressable>
  );
}

/** Card-like radio option used for shipping and payment selection. */
export function RadioOption({
  label,
  isSelected,
  onToggle,
  description,
  isDisabled = false,
  testID,
}: ToggleProps) {
  const { isFocused, isHovered, handlers } = useInteractionState();
  return (
    <Pressable
      {...handlers}
      testID={testID}
      onPress={onToggle}
      disabled={isDisabled}
      accessibilityRole="radio"
      accessibilityState={{ checked: isSelected, disabled: isDisabled }}
      accessibilityLabel={label}
      style={[
        styles.radioCard,
        (isSelected || isHovered) && styles.radioCardActive,
        isFocused && styles.focused,
        isDisabled && styles.disabled,
      ]}
    >
      <View style={[styles.radio, isSelected && styles.radioSelected]}>
        {isSelected ? <View style={styles.radioDot} /> : null}
      </View>
      <View style={styles.labelColumn}>
        <AppText variant="bodyStrong">{label}</AppText>
        {description}
      </View>
    </Pressable>
  );
}

export function Chip({ label, isSelected, onToggle, testID }: ToggleProps) {
  const { isFocused, handlers } = useInteractionState();
  return (
    <Pressable
      {...handlers}
      testID={testID}
      onPress={onToggle}
      accessibilityRole="button"
      accessibilityState={{ selected: isSelected }}
      style={[styles.chip, isSelected && styles.chipSelected, isFocused && styles.focused]}
    >
      <AppText variant="small" color={isSelected ? 'textInverse' : 'textPrimary'}>
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    minHeight: 32,
    paddingVertical: spacing.xs,
  },
  box: {
    width: 20,
    height: 20,
    borderRadius: radius.sm,
    borderWidth: 1.5,
    borderColor: colors.textSecondary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  boxSelected: { backgroundColor: colors.dark, borderColor: colors.dark },
  labelColumn: { flex: 1, gap: spacing.xxs },
  radioCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.background,
    minHeight: layout.minTouchTarget,
  },
  radioCardActive: { borderColor: colors.textPrimary },
  radio: {
    width: 20,
    height: 20,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.textSecondary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  radioSelected: { borderColor: colors.dark },
  radioDot: { width: 10, height: 10, borderRadius: radius.pill, backgroundColor: colors.dark },
  chip: {
    minHeight: 36,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
  chipSelected: { backgroundColor: colors.dark, borderColor: colors.dark },
  focused: { outlineColor: colors.focus, outlineWidth: 2, outlineStyle: 'solid' },
  disabled: { opacity: 0.5 },
});
