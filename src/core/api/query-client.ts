import { QueryClient } from '@tanstack/react-query';

import { AppError, type AppErrorCode } from '@/core/errors/app-error';

const MAX_RETRIES = 2;
const STALE_TIME_IN_MS = 60_000;

/** Retrying cannot fix client errors; only transient failures are retried. */
const retryableCodes: ReadonlySet<AppErrorCode> = new Set([
  'NETWORK_UNAVAILABLE',
  'TIMEOUT',
  'UNKNOWN',
]);

export function shouldRetry(failureCount: number, error: unknown): boolean {
  if (failureCount >= MAX_RETRIES) return false;
  return !(error instanceof AppError) || retryableCodes.has(error.code);
}

export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: STALE_TIME_IN_MS,
        retry: shouldRetry,
        refetchOnWindowFocus: false,
      },
      mutations: { retry: false },
    },
  });
}
