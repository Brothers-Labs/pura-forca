import { useId, useState, type ReactNode } from 'react';
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { colors, fontFamilies, layout, radius, spacing } from '@/shared/theme';

import { AppText } from './app-text';

export interface TextFieldProps extends Omit<TextInputProps, 'style'> {
  readonly label: string;
  readonly error?: string | null;
  readonly helperText?: string;
  readonly isRequired?: boolean;
  /** Applied on every change, e.g. CPF or CEP masks. */
  readonly formatValue?: (value: string) => string;
  /**
   * Control placed on the input's own line (e.g. "Aplicar"), so it lines up with the input
   * instead of the label, while the helper or error message stays below both.
   */
  readonly trailingAction?: ReactNode;
}

export function TextField({
  label,
  error,
  helperText,
  isRequired = false,
  formatValue,
  trailingAction,
  onChangeText,
  editable = true,
  ...props
}: TextFieldProps) {
  const [isFocused, setIsFocused] = useState(false);
  const inputId = useId();
  const message = error ?? helperText;

  const input = (
    <TextInput
      {...props}
      editable={editable}
      accessibilityLabel={label}
      accessibilityLabelledBy={`${inputId}-label`}
      accessibilityHint={message ?? undefined}
      aria-invalid={Boolean(error)}
      placeholderTextColor={colors.textMuted}
      onFocus={(event) => {
        setIsFocused(true);
        props.onFocus?.(event);
      }}
      onBlur={(event) => {
        setIsFocused(false);
        props.onBlur?.(event);
      }}
      onChangeText={(value) => onChangeText?.(formatValue ? formatValue(value) : value)}
      style={[
        styles.input,
        isFocused && styles.inputFocused,
        error ? styles.inputError : null,
        !editable && styles.inputDisabled,
      ]}
    />
  );

  return (
    <View style={styles.container}>
      <AppText variant="label" nativeID={`${inputId}-label`}>
        {label}
        {isRequired ? <AppText color="danger"> *</AppText> : null}
      </AppText>
      {trailingAction ? (
        <View style={styles.inputRow}>
          <View style={styles.inputSlot}>{input}</View>
          {trailingAction}
        </View>
      ) : (
        input
      )}
      {message ? (
        <AppText
          variant="caption"
          color={error ? 'danger' : 'textSecondary'}
          accessibilityLiveRegion={error ? 'polite' : 'none'}
          role={error ? 'alert' : undefined}
        >
          {message}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  // Grows to share a row with sibling fields. The basis must stay "auto": with 0, a field in a
  // column (the usual form layout) collapses to the label height and the inputs overlap.
  container: { gap: spacing.xs, flexGrow: 1, flexBasis: 'auto', minWidth: 140 },
  input: {
    minHeight: layout.minTouchTarget,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.background,
    color: colors.textPrimary,
    fontFamily: fontFamilies.regular,
    fontSize: 15,
  },
  inputRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  inputSlot: { flex: 1, minWidth: 0 },
  inputFocused: { borderColor: colors.textPrimary },
  inputError: { borderColor: colors.danger },
  inputDisabled: { backgroundColor: colors.backgroundSecondary, color: colors.textSecondary },
});
