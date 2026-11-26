import type { z } from 'zod';

import { AppError, appErrorCodes, type AppErrorCode } from '@/core/errors/app-error';

import { apiErrorResponseSchema } from './api-contracts';

type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

type QueryValue = string | number | boolean | null | undefined | readonly string[];

export interface HttpRequestOptions<TSchema extends z.ZodType> {
  readonly method?: HttpMethod;
  readonly query?: Readonly<Record<string, QueryValue>>;
  readonly body?: unknown;
  readonly schema: TSchema;
  readonly signal?: AbortSignal;
  readonly idempotencyKey?: string;
}

export interface HttpClientConfig {
  readonly baseUrl: string;
  readonly timeoutInMs: number;
  /** Returns the current access token. Web sessions should rely on HttpOnly cookies instead. */
  readonly getAccessToken?: () => Promise<string | null>;
}

export interface HttpClient {
  request<TSchema extends z.ZodType>(
    path: string,
    options: HttpRequestOptions<TSchema>,
  ): Promise<z.infer<TSchema>>;
}

const statusToErrorCode: Readonly<Record<number, AppErrorCode>> = {
  400: 'VALIDATION_FAILED',
  401: 'UNAUTHORIZED',
  403: 'FORBIDDEN',
  404: 'NOT_FOUND',
  409: 'CONFLICT',
  422: 'VALIDATION_FAILED',
};

function isKnownErrorCode(code: string): code is AppErrorCode {
  return (appErrorCodes as readonly string[]).includes(code);
}

export function buildUrl(
  baseUrl: string,
  path: string,
  query?: Readonly<Record<string, QueryValue>>,
): string {
  const normalizedBase = baseUrl.replace(/\/+$/, '');
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const searchParams = new URLSearchParams();

  for (const [key, value] of Object.entries(query ?? {})) {
    if (value === null || value === undefined || value === '') continue;
    if (Array.isArray(value)) {
      value.forEach((item) => searchParams.append(key, item));
      continue;
    }
    searchParams.append(key, String(value));
  }

  const queryString = searchParams.toString();
  return `${normalizedBase}${normalizedPath}${queryString ? `?${queryString}` : ''}`;
}

async function parseErrorResponse(response: Response): Promise<AppError> {
  const fallbackCode = statusToErrorCode[response.status] ?? 'UNKNOWN';
  try {
    const parsed = apiErrorResponseSchema.safeParse(await response.json());
    if (!parsed.success) return new AppError(fallbackCode);
    const { code, message, details, requestId } = parsed.data.error;
    return new AppError(isKnownErrorCode(code) ? code : fallbackCode, message, {
      details,
      requestId,
    });
  } catch {
    return new AppError(fallbackCode);
  }
}

function linkAbortSignals(timeoutInMs: number, externalSignal?: AbortSignal) {
  const controller = new AbortController();
  let didTimeout = false;
  const timeoutId = setTimeout(() => {
    didTimeout = true;
    controller.abort();
  }, timeoutInMs);
  const abortFromExternal = () => controller.abort();
  externalSignal?.addEventListener('abort', abortFromExternal, { once: true });

  return {
    signal: controller.signal,
    hasTimedOut: () => didTimeout,
    dispose: () => {
      clearTimeout(timeoutId);
      externalSignal?.removeEventListener('abort', abortFromExternal);
    },
  };
}

export function createHttpClient(config: HttpClientConfig): HttpClient {
  return {
    async request(path, options) {
      const { method = 'GET', query, body, schema, signal, idempotencyKey } = options;
      const abort = linkAbortSignals(config.timeoutInMs, signal);
      const accessToken = (await config.getAccessToken?.()) ?? null;

      const headers: Record<string, string> = { Accept: 'application/json' };
      if (body !== undefined) headers['Content-Type'] = 'application/json';
      if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
      if (idempotencyKey) headers['Idempotency-Key'] = idempotencyKey;

      let response: Response;
      try {
        response = await fetch(buildUrl(config.baseUrl, path, query), {
          method,
          headers,
          body: body === undefined ? undefined : JSON.stringify(body),
          signal: abort.signal,
          credentials: 'include',
        });
      } catch (error) {
        if (abort.hasTimedOut()) throw new AppError('TIMEOUT', undefined, { cause: error });
        if (abort.signal.aborted) {
          throw new AppError('REQUEST_CANCELLED', undefined, { cause: error });
        }
        throw new AppError('NETWORK_UNAVAILABLE', undefined, { cause: error });
      } finally {
        abort.dispose();
      }

      if (!response.ok) throw await parseErrorResponse(response);
      if (response.status === 204) return schema.parse(undefined);

      const parsed = schema.safeParse(await response.json());
      if (!parsed.success) {
        throw new AppError('INVALID_RESPONSE', undefined, {
          details: { path, issues: parsed.error.issues.length },
        });
      }
      return parsed.data;
    },
  };
}
