import { z } from 'zod';

import { AppError } from '@/core/errors/app-error';

import { buildUrl, createHttpClient } from './http-client';

const jsonResponse = (status: number, body: unknown) =>
  ({ ok: status >= 200 && status < 300, status, json: async () => body }) as Response;

describe('buildUrl', () => {
  it('joins paths and serializes arrays while skipping empty values', () => {
    expect(
      buildUrl('http://api.test/v1/', 'products', {
        brand: ['a', 'b'],
        page: 2,
        q: '',
        sort: undefined,
      }),
    ).toBe('http://api.test/v1/products?brand=a&brand=b&page=2');
  });
});

describe('createHttpClient', () => {
  const originalFetch = globalThis.fetch;
  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  const client = createHttpClient({
    baseUrl: 'http://api.test/v1',
    timeoutInMs: 1000,
    getAccessToken: async () => 'token-123',
  });

  it('validates successful responses and sends auth and idempotency headers', async () => {
    const fetchMock = jest.fn().mockResolvedValue(jsonResponse(200, { data: { id: 'x' } }));
    globalThis.fetch = fetchMock;

    const result = await client.request('/items', {
      method: 'POST',
      body: { a: 1 },
      idempotencyKey: 'key-1',
      schema: z.object({ data: z.object({ id: z.string() }) }),
    });

    expect(result).toEqual({ data: { id: 'x' } });
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(init.headers).toMatchObject({
      Authorization: 'Bearer token-123',
      'Idempotency-Key': 'key-1',
    });
  });

  it('maps the standard error envelope to AppError', async () => {
    globalThis.fetch = jest.fn().mockResolvedValue(
      jsonResponse(404, {
        error: {
          code: 'PRODUCT_NOT_FOUND',
          message: 'Produto não encontrado.',
          requestId: 'req_1',
        },
      }),
    );
    await expect(client.request('/products/x', { schema: z.unknown() })).rejects.toMatchObject({
      code: 'PRODUCT_NOT_FOUND',
      requestId: 'req_1',
    });
  });

  it('rejects responses that break the contract', async () => {
    globalThis.fetch = jest.fn().mockResolvedValue(jsonResponse(200, { unexpected: true }));
    await expect(
      client.request('/items', { schema: z.object({ data: z.array(z.string()) }) }),
    ).rejects.toMatchObject({ code: 'INVALID_RESPONSE' });
  });

  it('reports network failures', async () => {
    globalThis.fetch = jest.fn().mockRejectedValue(new TypeError('Failed to fetch'));
    const error: unknown = await client
      .request('/items', { schema: z.unknown() })
      .catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(AppError);
    expect(error).toMatchObject({ code: 'NETWORK_UNAVAILABLE' });
  });
});
