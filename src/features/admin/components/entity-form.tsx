import { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View, type ViewInstance } from 'react-native';
import type { z } from 'zod';

import { AppError, getErrorMessage } from '@/core/errors/app-error';
import { AppText } from '@/shared/components/app-text';
import { Button } from '@/shared/components/button';
import { DateField } from '@/shared/components/date-field';
import { ConfirmDialog, ModalDialog } from '@/shared/components/modal-dialog';
import { Checkbox, Chip } from '@/shared/components/selection-controls';
import { StickyFooter } from '@/shared/components/sticky-footer';
import { TextField } from '@/shared/components/text-field';
import { toast } from '@/shared/components/toast';
import { useUnsavedChangesWarning } from '@/shared/hooks/use-unsaved-changes-warning';
import { colors, radius, spacing } from '@/shared/theme';
import { focusFirstInvalidField } from '@/shared/utils/focus-first-invalid-field';
import {
  formatCalendarDate,
  parseCalendarDate,
  storeDayBoundaryIso,
  toStoreCalendarDate,
  type DayBoundary,
} from '@/shared/utils/date';
import { formatCurrency, maskCurrencyInput, parseCurrencyInputToCents } from '@/shared/utils/money';

import { adminResourceDefinitions } from '../config/resource-definitions';
import { adminResourceSchemas } from '../models/admin-resources';
import { useAdminSave, useReferenceOptions } from '../hooks/use-admin';
import type { ReferenceOption, ReferenceResource } from '../models/reference-option';
import type { AdminEntityMap } from '../repositories/admin.repository';
import { assignErrorsToFields, validateDraft, type FieldErrors } from '../utils/form-validation';
import { getAtPath, setAtPath } from '../utils/object-path';
import { ReferenceField } from './reference-field';

export type FieldDescriptor =
  | { readonly kind: 'text' | 'multiline' | 'nullableText'; readonly path: string; readonly label: string }
  | { readonly kind: 'integer' | 'nullableInteger'; readonly path: string; readonly label: string }
  | { readonly kind: 'money' | 'nullableMoney'; readonly path: string; readonly label: string }
  /** Edited as a store day (DD/MM/AAAA) and stored as its first or last instant, in ISO 8601. */
  | { readonly kind: 'nullableDate'; readonly path: string; readonly label: string; readonly boundary: DayBoundary }
  | { readonly kind: 'boolean'; readonly path: string; readonly label: string }
  | { readonly kind: 'list'; readonly path: string; readonly label: string; readonly helper?: string }
  | SelectFieldDescriptor
  | ReferenceFieldDescriptor;

export interface SelectOption {
  readonly value: string;
  readonly label: string;
}

/** A choice among fixed values, as chips (single) or a searchable list (multiple). */
export interface SelectFieldDescriptor {
  readonly kind: 'select' | 'multiSelect';
  readonly path: string;
  readonly label: string;
  readonly options: readonly SelectOption[];
  /** Single selects only: narrows the choices using the record being edited. */
  readonly filterOptions?: (option: SelectOption, draft: unknown) => boolean;
}

/** A link to other records by id, edited by picking them by name. */
export interface ReferenceFieldDescriptor {
  readonly kind: 'reference' | 'referenceList';
  readonly path: string;
  readonly label: string;
  readonly resource: ReferenceResource;
  /** Single references only: allows clearing the link (stored as null). */
  readonly isOptional?: boolean;
  /** Narrows the choices using the record being edited, e.g. subcategories of its category. */
  readonly filterOptions?: (option: ReferenceOption, draft: unknown) => boolean;
  /** Paths reset to null when this value changes, e.g. the subcategory when the category changes. */
  readonly clearsPaths?: readonly string[];
}

export interface FieldSection {
  readonly title: string;
  readonly fields: readonly FieldDescriptor[];
}

function isMoneyField(field: FieldDescriptor): boolean {
  return field.kind === 'money' || field.kind === 'nullableMoney';
}

function isIntegerField(field: FieldDescriptor): boolean {
  return field.kind === 'integer' || field.kind === 'nullableInteger';
}

const DIGITS_ONLY = (text: string) => text.replace(/\D/g, '');

/** Keeps the typed text in shape: amounts as R$ 0,00 and integers as digits only. */
function inputMaskFor(field: FieldDescriptor): ((text: string) => string) | undefined {
  if (isMoneyField(field)) return maskCurrencyInput;
  if (isIntegerField(field)) return DIGITS_ONLY;
  return undefined;
}

/** Text representation used while editing; converted back on change. */
function toInputText(field: FieldDescriptor, value: unknown): string {
  if (value === null || value === undefined) return '';
  if (isMoneyField(field)) {
    return typeof value === 'number' ? formatCurrency(value) : '';
  }
  if (field.kind === 'nullableDate') {
    return typeof value === 'string' ? formatCalendarDate(toStoreCalendarDate(new Date(value))) : '';
  }
  if (field.kind === 'list') return Array.isArray(value) ? value.join(', ') : '';
  return String(value);
}

function fromInputText(field: FieldDescriptor, text: string): unknown {
  const trimmed = text.trim();
  switch (field.kind) {
    case 'nullableText':
      return trimmed.length > 0 ? text : null;
    case 'integer':
      return trimmed === '' ? 0 : Number.parseInt(trimmed, 10);
    case 'nullableInteger':
      return trimmed === '' ? null : Number.parseInt(trimmed, 10);
    case 'money':
      return parseCurrencyInputToCents(text) ?? -1;
    case 'nullableMoney':
      return trimmed === '' ? null : (parseCurrencyInputToCents(text) ?? -1);
    case 'nullableDate': {
      // An incomplete date stores nothing yet; inputTextErrors reports it on the field.
      const date = parseCalendarDate(text);
      return date ? storeDayBoundaryIso(date, field.boundary) : null;
    }
    case 'list':
      return text
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean);
    default:
      return text;
  }
}

function toIdList(value: unknown): readonly string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [];
}

function ReferenceInput({
  field,
  draft,
  error,
  onChange,
}: {
  field: ReferenceFieldDescriptor;
  draft: unknown;
  error: string | null;
  onChange: (value: unknown) => void;
}) {
  const { options, isLoading } = useReferenceOptions(field.resource);
  const [isCreating, setIsCreating] = useState(false);
  const { filterOptions } = field;
  const value = getAtPath(draft, field.path);
  const selected = field.kind === 'referenceList' ? toIdList(value) : [value];
  // Records already linked stay listed even outside the filter, so they show by name.
  const visibleOptions = filterOptions
    ? options.filter((option) => filterOptions(option, draft) || selected.includes(option.value))
    : options;
  const common = {
    label: field.label,
    options: visibleOptions,
    isLoading,
    error,
    testID: `field-${field.path}`,
    createAction: {
      label: `Cadastrar ${adminResourceDefinitions[field.resource].singular}`,
      onPress: () => setIsCreating(true),
    },
  };

  // A record created from the field is linked right away: appended to lists, set on single links.
  const linkCreated = (id: string) => {
    setIsCreating(false);
    onChange(field.kind === 'referenceList' ? [...toIdList(value), id] : id);
  };

  return (
    <>
      {field.kind === 'referenceList' ? (
        <ReferenceField {...common} isMultiple value={toIdList(value)} onChange={onChange} />
      ) : (
        <ReferenceField
          {...common}
          isMultiple={false}
          isOptional={field.isOptional === true}
          value={typeof value === 'string' && value !== '' ? value : null}
          onChange={onChange}
        />
      )}
      {isCreating ? (
        <InlineCreateDialog resource={field.resource} onCreated={linkCreated} onClose={() => setIsCreating(false)} />
      ) : null}
    </>
  );
}

/** Registers a linked record (a brand, a category…) without leaving the form being edited. */
function InlineCreateDialog<Resource extends ReferenceResource>({
  resource,
  onCreated,
  onClose,
}: {
  resource: Resource;
  onCreated: (id: string) => void;
  onClose: () => void;
}) {
  const definition = adminResourceDefinitions[resource];
  const [initialValue] = useState(() => definition.createEmpty());
  const save = useAdminSave(resource);
  return (
    <ModalDialog isVisible title={definition.createLabel} onClose={onClose}>
      <EntityForm<AdminEntityMap[Resource]>
        initialValue={initialValue}
        sections={definition.sections}
        schema={adminResourceSchemas[resource]}
        isSaving={save.isPending}
        error={save.error}
        onCancel={onClose}
        onSave={(entity) =>
          save.mutate(entity, {
            onSuccess: (saved) => {
              toast.success('Cadastro salvo.');
              onCreated(saved.id);
            },
          })
        }
      />
    </ModalDialog>
  );
}

function issuesByPath(error: unknown): Record<string, string> {
  if (!(error instanceof AppError) || error.code !== 'VALIDATION_FAILED') return {};
  const details = error.details as { path?: string | null } | null;
  return details?.path ? { [details.path]: error.message } : {};
}

/** Typed text the draft cannot hold faithfully (an amount or a date that does not parse). */
function inputTextErrors(fields: readonly FieldDescriptor[], texts: Readonly<Record<string, string>>): FieldErrors {
  const errors: Record<string, string> = {};
  for (const field of fields) {
    const text = texts[field.path]?.trim();
    if (!text) continue;
    if (isMoneyField(field) && parseCurrencyInputToCents(text) === null) {
      errors[field.path] = 'Informe um valor em reais (ex.: 149,90).';
    } else if (field.kind === 'nullableDate' && parseCalendarDate(text) === null) {
      errors[field.path] = 'Informe uma data válida (DD/MM/AAAA).';
    }
  }
  return errors;
}

function describeErrorCount(count: number): string {
  return count === 1 ? '1 campo precisa de ajuste.' : `${count} campos precisam de ajuste.`;
}

interface EntityFormProps<TEntity> {
  readonly initialValue: TEntity;
  readonly sections: readonly FieldSection[];
  /** The schema the service enforces, checked here first so every problem shows on its field. */
  readonly schema: z.ZodType;
  readonly onSave: (entity: TEntity) => void;
  readonly onCancel: () => void;
  readonly isSaving: boolean;
  readonly error: unknown;
}

/**
 * Descriptor-driven editor shared by every admin resource. Saving first validates the draft
 * with the same Zod schema the service uses: invalid fields are marked with their messages and
 * the first one is brought into view; once shown, the messages follow the edits.
 */
export function EntityForm<TEntity>({
  initialValue,
  sections,
  schema,
  onSave,
  onCancel,
  isSaving,
  error,
}: EntityFormProps<TEntity>) {
  const [draft, setDraft] = useState(initialValue);
  const [texts, setTexts] = useState<Record<string, string>>({});
  const [isConfirmingDiscard, setIsConfirmingDiscard] = useState(false);
  const [hasTriedSaving, setHasTriedSaving] = useState(false);
  const [focusRequest, setFocusRequest] = useState(0);
  const formRef = useRef<ViewInstance>(null);
  const fields = useMemo(() => sections.flatMap((section) => section.fields), [sections]);
  // Checkboxes cannot show a message, so their (unlikely) errors go to the summary instead.
  const errorFieldPaths = useMemo(
    () => fields.filter((field) => field.kind !== 'boolean').map((field) => field.path),
    [fields],
  );
  const collectClientErrors = (): FieldErrors => ({ ...validateDraft(schema, draft), ...inputTextErrors(fields, texts) });
  const clientErrors = hasTriedSaving ? collectClientErrors() : {};
  const clientErrorCount = Object.keys(clientErrors).length;
  const { byField: fieldErrors, unassigned: unassignedErrors } = assignErrorsToFields(
    { ...issuesByPath(error), ...clientErrors },
    errorFieldPaths,
  );
  const isDirty = useMemo(() => JSON.stringify(draft) !== JSON.stringify(initialValue), [draft, initialValue]);
  useUnsavedChangesWarning(isDirty);

  // Runs after the messages render, so the invalid fields are already marked; a rejection from
  // the service (a field error found only there) lands on its field the same way.
  useEffect(() => {
    if (focusRequest > 0 || error) focusFirstInvalidField(formRef.current);
  }, [focusRequest, error]);

  const save = () => {
    setHasTriedSaving(true);
    if (Object.keys(collectClientErrors()).length > 0) {
      setFocusRequest((request) => request + 1);
      return;
    }
    onSave(draft);
  };

  const cancel = () => (isDirty ? setIsConfirmingDiscard(true) : onCancel());

  const update = (field: FieldDescriptor, value: unknown) => setDraft((current) => setAtPath(current, field.path, value));

  const renderField = (field: FieldDescriptor) => {
    const value = getAtPath(draft, field.path);
    const errorMessage = fieldErrors[field.path] ?? null;
    if (field.kind === 'boolean') {
      return <Checkbox key={field.path} label={field.label} isSelected={value === true} onToggle={() => update(field, value !== true)} />;
    }
    if (field.kind === 'reference' || field.kind === 'referenceList') {
      return (
        <ReferenceInput
          key={field.path}
          field={field}
          draft={draft}
          error={errorMessage}
          onChange={(next) =>
            setDraft((current) => {
              const updated = setAtPath(current, field.path, next);
              if (getAtPath(current, field.path) === next) return updated;
              return (field.clearsPaths ?? []).reduce((entity, path) => setAtPath(entity, path, null), updated);
            })
          }
        />
      );
    }
    if (field.kind === 'multiSelect') {
      return (
        <ReferenceField
          key={field.path}
          label={field.label}
          options={field.options.map((option) => ({ ...option, description: null, parentId: null }))}
          isLoading={false}
          error={errorMessage}
          testID={`field-${field.path}`}
          isMultiple
          value={toIdList(value)}
          onChange={(next) => update(field, next)}
        />
      );
    }
    if (field.kind === 'select') {
      const { filterOptions } = field;
      // The current value stays visible even outside the filter, so an invalid choice can be seen and fixed.
      const visibleOptions = filterOptions
        ? field.options.filter((option) => filterOptions(option, draft) || option.value === value)
        : field.options;
      return (
        <View key={field.path} style={styles.select} aria-invalid={Boolean(errorMessage)}>
          <AppText variant="label">{field.label}</AppText>
          <View style={styles.chips}>
            {visibleOptions.map((option) => (
              <Chip key={option.value} label={option.label} isSelected={value === option.value} onToggle={() => update(field, option.value)} />
            ))}
          </View>
          {errorMessage ? <AppText variant="caption" color="danger">{errorMessage}</AppText> : null}
        </View>
      );
    }
    const changeText = (text: string) => {
      setTexts((current) => ({ ...current, [field.path]: text }));
      update(field, fromInputText(field, text));
    };
    if (field.kind === 'nullableDate') {
      return (
        <DateField
          key={field.path}
          label={field.label}
          value={texts[field.path] ?? toInputText(field, value)}
          helperText={field.boundary === 'start' ? 'Vale a partir das 00:00 deste dia (horário de Brasília).' : 'Vale até as 23:59 deste dia (horário de Brasília).'}
          error={errorMessage}
          testID={`field-${field.path}`}
          onChangeText={changeText}
        />
      );
    }
    return (
      <TextField
        key={field.path}
        label={field.label}
        value={texts[field.path] ?? toInputText(field, value)}
        multiline={field.kind === 'multiline'}
        keyboardType={isIntegerField(field) || isMoneyField(field) ? 'number-pad' : 'default'}
        formatValue={inputMaskFor(field)}
        helperText={field.kind === 'list' ? (field.helper ?? 'Separe os valores por vírgula.') : isMoneyField(field) ? 'Digite só os números: os centavos entram por último.' : undefined}
        error={errorMessage}
        testID={`field-${field.path}`}
        onChangeText={changeText}
      />
    );
  };

  return (
    <View ref={formRef} style={styles.form}>
      {sections.map((section) => (
        <View key={section.title} style={styles.section}>
          <AppText variant="heading3">{section.title}</AppText>
          <View style={styles.grid}>{section.fields.map(renderField)}</View>
        </View>
      ))}
      {clientErrorCount > 0 ? (
        <View style={styles.error} role="alert" testID="entity-form-errors">
          <AppText color="danger">Revise os campos destacados: {describeErrorCount(clientErrorCount)}</AppText>
          {unassignedErrors.map((message) => (
            <AppText key={message} variant="small" color="danger">
              {message}
            </AppText>
          ))}
        </View>
      ) : error ? (
        <View style={styles.error} role="alert">
          <AppText color="danger">{getErrorMessage(error)}</AppText>
        </View>
      ) : null}
      <StickyFooter style={styles.actions}>
        {isDirty ? (
          <AppText variant="caption" color="textSecondary" style={styles.dirtyHint} testID="entity-form-dirty">
            Alterações não salvas
          </AppText>
        ) : null}
        <Button label="Cancelar" variant="ghost" onPress={cancel} testID="entity-cancel" />
        <Button label="Salvar" isLoading={isSaving} onPress={save} testID="entity-save" />
      </StickyFooter>
      <ConfirmDialog
        isVisible={isConfirmingDiscard}
        title="Descartar alterações?"
        message="As alterações feitas neste formulário serão perdidas."
        confirmLabel="Descartar"
        isDestructive
        onCancel={() => setIsConfirmingDiscard(false)}
        onConfirm={() => {
          setIsConfirmingDiscard(false);
          onCancel();
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: spacing.xl },
  section: { gap: spacing.md },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  select: { gap: spacing.xs, flexBasis: '100%' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  error: { gap: spacing.xs, padding: spacing.md, borderRadius: radius.md, backgroundColor: colors.dangerSurface },
  // Long forms keep Save in reach: the bar sticks to the bottom of the screen until the form ends.
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.background,
  },
  dirtyHint: { marginRight: 'auto' },
});
