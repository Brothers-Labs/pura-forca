import type { z } from 'zod';

/** First message for each invalid path, keyed like the form fields (`seo.title`). */
export type FieldErrors = Readonly<Record<string, string>>;

type RawIssue = z.core.$ZodRawIssue;

function isBlank(input: unknown): boolean {
  return (
    input === undefined || input === null || (typeof input === 'string' && input.trim() === '')
  );
}

function describeTooSmall(issue: Extract<RawIssue, { code: 'too_small' }>): string {
  const minimum = Number(issue.minimum);
  switch (issue.origin) {
    case 'string':
      return minimum <= 1 ? 'Preencha este campo.' : `Use pelo menos ${minimum} caracteres.`;
    case 'array':
    case 'set':
      return minimum <= 1
        ? 'Selecione pelo menos uma opção.'
        : `Selecione pelo menos ${minimum} opções.`;
    default:
      return issue.inclusive
        ? `Informe um valor a partir de ${minimum}.`
        : `Informe um valor maior que ${minimum}.`;
  }
}

function describeTooBig(issue: Extract<RawIssue, { code: 'too_big' }>): string {
  const maximum = Number(issue.maximum);
  switch (issue.origin) {
    case 'string':
      return `Use no máximo ${maximum} caracteres.`;
    case 'array':
    case 'set':
      return `Selecione no máximo ${maximum} opções.`;
    default:
      return issue.inclusive
        ? `Informe um valor até ${maximum}.`
        : `Informe um valor menor que ${maximum}.`;
  }
}

function describeInvalidFormat(issue: Extract<RawIssue, { code: 'invalid_format' }>): string {
  switch (issue.format) {
    case 'url':
      return 'Informe um endereço completo, começando com https://.';
    case 'email':
      return 'Informe um e-mail válido.';
    case 'datetime':
    case 'date':
      return 'Informe uma data válida.';
    default:
      return 'Formato inválido.';
  }
}

/**
 * Brazilian Portuguese wording for Zod's default issues. Messages written in the schemas
 * (refinements, custom regex messages) take precedence over this map and are kept as written.
 */
export function describeFieldIssue(issue: RawIssue): string {
  switch (issue.code) {
    case 'invalid_type':
      return isBlank(issue.input) ? 'Preencha este campo.' : 'Valor inválido.';
    case 'too_small':
      return describeTooSmall(issue);
    case 'too_big':
      return describeTooBig(issue);
    case 'invalid_format':
      return describeInvalidFormat(issue);
    case 'invalid_value':
      return 'Escolha uma das opções.';
    default:
      return 'Valor inválido.';
  }
}

/** Validates a form draft against the same schema the service enforces, collecting every field. */
export function validateDraft(schema: z.ZodType, draft: unknown): FieldErrors {
  const result = schema.safeParse(draft, { error: describeFieldIssue });
  if (result.success) return {};
  const errors: Record<string, string> = {};
  for (const issue of result.error.issues) {
    const path = issue.path.map(String).join('.');
    errors[path] ??= issue.message;
  }
  return errors;
}

/**
 * Moves each error to the form field that edits it: a field edits its own path and everything
 * below it (`images` covers `images.0.url`). Errors no field can show are returned apart.
 */
export function assignErrorsToFields(
  errors: FieldErrors,
  fieldPaths: readonly string[],
): { readonly byField: FieldErrors; readonly unassigned: readonly string[] } {
  const byField: Record<string, string> = {};
  const unassigned: string[] = [];
  for (const [path, message] of Object.entries(errors)) {
    const fieldPath = fieldPaths.find(
      (candidate) => path === candidate || path.startsWith(`${candidate}.`),
    );
    if (fieldPath === undefined) unassigned.push(message);
    else byField[fieldPath] ??= message;
  }
  return { byField, unassigned };
}
