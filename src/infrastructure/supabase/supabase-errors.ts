import type { PostgrestError } from '@supabase/supabase-js';

import { AppError, type AppErrorCode } from '@/core/errors/app-error';

/** Maps PostgREST errors to domain errors without leaking SQL details to the UI. */
export function toAppErrorFromPostgrest(
  error: PostgrestError,
  notFoundCode: AppErrorCode = 'NOT_FOUND',
): AppError {
  if (error.code === 'PGRST116') return new AppError(notFoundCode);
  if (error.code === '42501' || error.code === 'PGRST301') return new AppError('FORBIDDEN');
  if (error.code === '23505') return new AppError('CONFLICT');
  if (error.code?.startsWith('23')) return new AppError('VALIDATION_FAILED');
  return new AppError('UNKNOWN', undefined, { details: { code: error.code } });
}

export function unwrap<TData>(
  result: { data: TData | null; error: PostgrestError | null },
  notFoundCode?: AppErrorCode,
): NonNullable<TData> {
  if (result.error) throw toAppErrorFromPostgrest(result.error, notFoundCode);
  if (result.data === null || result.data === undefined)
    throw new AppError(notFoundCode ?? 'NOT_FOUND');
  return result.data;
}
