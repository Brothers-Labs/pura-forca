import { AppError } from '@/core/errors/app-error';

import type { HttpClient } from './http-client';

/** Supabase domains without an implementation must never fall through to a separate REST API. */
export const unavailableHttpClient: HttpClient = {
  async request() {
    throw new AppError('NOT_IMPLEMENTED', 'Esta funcionalidade ainda não está disponível no Supabase.');
  },
};
