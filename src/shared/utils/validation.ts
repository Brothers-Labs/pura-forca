import type { z } from 'zod';

import { AppError } from '@/core/errors/app-error';

/** Validates external input at service boundaries, surfacing the first readable message. */
export function parseOrThrow<TSchema extends z.ZodType>(
  schema: TSchema,
  input: unknown,
): z.infer<TSchema> {
  const result = schema.safeParse(input);
  if (!result.success) {
    const firstIssue = result.error.issues[0];
    throw new AppError('VALIDATION_FAILED', firstIssue?.message, {
      details: { path: firstIssue?.path.join('.') ?? null },
    });
  }
  return result.data;
}
