import { Check, ChevronDown } from 'lucide-react-native';
import { useId, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Button } from '@/shared/components/button';
import { AppText } from '@/shared/components/app-text';
import { ModalDialog } from '@/shared/components/modal-dialog';
import { Listbox } from '@/shared/components/listbox';
import { Checkbox } from '@/shared/components/selection-controls';
import { LoadingIndicator } from '@/shared/components/state-views';
import { TextField } from '@/shared/components/text-field';
import { useInteractionState } from '@/shared/hooks/use-interaction-state';
import { colors, layout, radius, spacing } from '@/shared/theme';
import { normalizeForSearch } from '@/shared/utils/text';

import type { ReferenceOption } from '../models/reference-option';

interface ReferenceFieldBaseProps {
  readonly label: string;
  readonly options: readonly ReferenceOption[];
  readonly isLoading: boolean;
  readonly error: string | null;
  readonly testID: string;
}

interface SingleReferenceFieldProps extends ReferenceFieldBaseProps {
  readonly isMultiple: false;
  readonly value: string | null;
  /** Adds a "Nenhuma" choice that stores null. */
  readonly isOptional: boolean;
  readonly onChange: (value: string | null) => void;
}

interface MultipleReferenceFieldProps extends ReferenceFieldBaseProps {
  readonly isMultiple: true;
  readonly value: readonly string[];
  readonly onChange: (value: readonly string[]) => void;
}

export type ReferenceFieldProps = SingleReferenceFieldProps | MultipleReferenceFieldProps;

const EMPTY_SELECTION_LABEL = 'Nenhuma';

function selectedValues(props: ReferenceFieldProps): readonly string[] {
  if (props.isMultiple) return props.value;
  return props.value ? [props.value] : [];
}

/** Ids missing from the options stay visible, so stale links are noticed instead of hidden. */
function describeSelection(values: readonly string[], options: readonly ReferenceOption[]): string {
  return values
    .map(
      (value) =>
        options.find((option) => option.value === value)?.label ?? `${value} (não encontrado)`,
    )
    .join(', ');
}

function matchesSearch(option: ReferenceOption, normalizedSearch: string): boolean {
  if (normalizedSearch === '') return true;
  const haystack = normalizeForSearch(
    `${option.label} ${option.description ?? ''} ${option.value}`,
  );
  return haystack.includes(normalizedSearch);
}

function SingleOptionRow({
  label,
  description,
  isSelected,
  onPress,
  testID,
}: {
  label: string;
  description: string | null;
  isSelected: boolean;
  onPress: () => void;
  testID: string;
}) {
  const { isHovered, isFocused, handlers } = useInteractionState();
  return (
    <Pressable
      {...handlers}
      role="option"
      aria-selected={isSelected}
      accessibilityLabel={label}
      onPress={onPress}
      testID={testID}
      style={[
        styles.option,
        isHovered && styles.optionHovered,
        isSelected && styles.optionSelected,
        isFocused && styles.focused,
      ]}
    >
      <View style={styles.optionText}>
        <AppText variant={isSelected ? 'label' : 'small'}>{label}</AppText>
        {description ? (
          <AppText variant="caption" color="textSecondary">
            {description}
          </AppText>
        ) : null}
      </View>
      {isSelected ? <Check size={16} color={colors.textPrimary} strokeWidth={2.4} /> : null}
    </Pressable>
  );
}

/**
 * Combobox for fields that link to another record by id: shows the record names, searches by
 * name, description or id, and stores only the id.
 */
export function ReferenceField(props: ReferenceFieldProps) {
  const { label, options, isLoading, error, testID } = props;
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const trigger = useInteractionState();
  const listboxId = useId();
  const values = selectedValues(props);
  const summary = describeSelection(values, options);

  const visibleOptions = useMemo(() => {
    const normalizedSearch = normalizeForSearch(search.trim());
    return options.filter((option) => matchesSearch(option, normalizedSearch));
  }, [options, search]);

  const close = () => {
    setIsOpen(false);
    setSearch('');
  };

  const choose = (value: string | null) => {
    if (props.isMultiple) {
      if (value === null) return;
      props.onChange(
        values.includes(value) ? values.filter((item) => item !== value) : [...values, value],
      );
      return;
    }
    props.onChange(value);
    close();
  };

  return (
    <View style={styles.container}>
      <AppText variant="label">{label}</AppText>
      <Pressable
        {...trigger.handlers}
        role="combobox"
        aria-expanded={isOpen}
        aria-controls={listboxId}
        aria-invalid={Boolean(error)}
        accessibilityLabel={label}
        accessibilityHint={summary || 'Nenhum item selecionado'}
        onPress={() => setIsOpen(true)}
        testID={testID}
        style={[
          styles.trigger,
          trigger.isHovered && styles.triggerHovered,
          error ? styles.triggerError : null,
          trigger.isFocused && styles.focused,
        ]}
      >
        <AppText
          variant="body"
          color={summary ? 'textPrimary' : 'textMuted'}
          numberOfLines={1}
          style={styles.triggerText}
        >
          {summary || (props.isMultiple ? 'Selecione um ou mais' : 'Selecione')}
        </AppText>
        <ChevronDown size={18} color={colors.textSecondary} strokeWidth={1.8} />
      </Pressable>
      {error ? (
        <AppText variant="caption" color="danger" role="alert">
          {error}
        </AppText>
      ) : null}
      <ModalDialog
        isVisible={isOpen}
        title={label}
        onClose={close}
        footer={
          props.isMultiple ? (
            <Button
              label={`Concluir (${values.length})`}
              onPress={close}
              testID={`${testID}-done`}
            />
          ) : undefined
        }
      >
        <TextField
          label="Buscar"
          value={search}
          onChangeText={setSearch}
          placeholder="Nome, código ou ID"
          autoFocus
          testID={`${testID}-search`}
        />
        {isLoading ? <LoadingIndicator /> : null}
        <Listbox id={listboxId} label={label}>
          <View style={styles.options}>
            {!props.isMultiple && props.isOptional && search.trim() === '' ? (
              <SingleOptionRow
                label={EMPTY_SELECTION_LABEL}
                description={null}
                isSelected={props.value === null}
                onPress={() => choose(null)}
                testID={`${testID}-option-none`}
              />
            ) : null}
            {visibleOptions.map((option) =>
              props.isMultiple ? (
                <Checkbox
                  key={option.value}
                  label={option.label}
                  description={
                    option.description ? (
                      <AppText variant="caption" color="textSecondary">
                        {option.description}
                      </AppText>
                    ) : undefined
                  }
                  isSelected={values.includes(option.value)}
                  onToggle={() => choose(option.value)}
                  testID={`${testID}-option-${option.value}`}
                />
              ) : (
                <SingleOptionRow
                  key={option.value}
                  label={option.label}
                  description={option.description}
                  isSelected={props.value === option.value}
                  onPress={() => choose(option.value)}
                  testID={`${testID}-option-${option.value}`}
                />
              ),
            )}
            {!isLoading && visibleOptions.length === 0 ? (
              <AppText variant="small" color="textSecondary">
                Nenhum registro encontrado.
              </AppText>
            ) : null}
          </View>
        </Listbox>
      </ModalDialog>
    </View>
  );
}

const styles = StyleSheet.create({
  // Same sizing as TextField, so references share rows with the other inputs.
  container: { gap: spacing.xs, flexGrow: 1, flexBasis: 'auto', minWidth: 200 },
  trigger: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: layout.minTouchTarget,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.background,
  },
  triggerHovered: { borderColor: colors.textPrimary },
  triggerError: { borderColor: colors.danger },
  triggerText: { flex: 1, minWidth: 0 },
  options: { gap: spacing.xxs, paddingTop: spacing.sm },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: layout.minTouchTarget,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.md,
  },
  optionHovered: { backgroundColor: colors.backgroundSecondary },
  optionSelected: { backgroundColor: colors.backgroundSecondary },
  optionText: { flex: 1, minWidth: 0 },
  focused: { outlineColor: colors.focus, outlineWidth: 2, outlineStyle: 'solid', outlineOffset: 1 },
});
