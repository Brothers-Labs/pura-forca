import type { AuthError, PostgrestError } from '@supabase/supabase-js';

import { AppError, appErrorCodes, type AppErrorCode } from '@/core/errors/app-error';

const authErrorCodes: Readonly<Record<string, AppErrorCode>> = {
  invalid_credentials: 'INVALID_CREDENTIALS',
  user_already_exists: 'EMAIL_ALREADY_REGISTERED',
  email_exists: 'EMAIL_ALREADY_REGISTERED',
  email_not_confirmed: 'EMAIL_CONFIRMATION_REQUIRED',
  session_not_found: 'UNAUTHORIZED',
  session_expired: 'UNAUTHORIZED',
  refresh_token_not_found: 'UNAUTHORIZED',
  weak_password: 'VALIDATION_FAILED',
  same_password: 'VALIDATION_FAILED',
  validation_failed: 'VALIDATION_FAILED',
  otp_expired: 'VALIDATION_FAILED',
  over_request_rate_limit: 'UNKNOWN',
  over_email_send_rate_limit: 'UNKNOWN',
};

const authErrorMessages: Readonly<Record<string, string>> = {
  weak_password: 'A senha não atende aos requisitos de segurança.',
  same_password: 'A nova senha deve ser diferente da atual.',
  otp_expired: 'Link de redefinição inválido ou expirado. Solicite um novo.',
  over_request_rate_limit: 'Muitas tentativas. Aguarde alguns minutos e tente novamente.',
  over_email_send_rate_limit: 'Muitas solicitações de e-mail. Aguarde alguns minutos.',
};

/** Maps Supabase Auth errors to domain errors; the raw message is never shown to customers. */
export function toAppErrorFromAuth(error: AuthError): AppError {
  const code = error.code ?? '';
  const appCode = authErrorCodes[code] ?? (error.status === 401 ? 'UNAUTHORIZED' : 'UNKNOWN');
  return new AppError(appCode, authErrorMessages[code], {
    details: { authCode: code || null, status: error.status ?? null },
    cause: error,
  });
}

function isAppErrorCode(value: string): value is AppErrorCode {
  return (appErrorCodes as readonly string[]).includes(value);
}

/**
 * Database functions raise business rule violations as SQLSTATE P0001 with the app error code
 * as message and a customer-facing text as detail (private.raise_domain_error).
 */
function toDomainError(error: PostgrestError): AppError | null {
  if (error.code !== 'P0001' || !isAppErrorCode(error.message)) return null;
  return new AppError(error.message, error.details || undefined, { cause: error });
}

/** Maps PostgREST errors to domain errors without leaking SQL details to the UI. */
export function toAppErrorFromPostgrest(
  error: PostgrestError,
  notFoundCode: AppErrorCode = 'NOT_FOUND',
): AppError {
  const domainError = toDomainError(error);
  if (domainError) return domainError;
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
