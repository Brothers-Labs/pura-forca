import { z } from 'zod';

import type { HttpClient } from '@/core/api/http-client';
import { dataResponseSchema } from '@/core/api/api-contracts';
import { isAppErrorWithCode } from '@/core/errors/app-error';
import {
  addressLookupSchema,
  type AddressLookup,
} from '@/features/shipping/models/shipping.schema';
import type { AddressLookupAdapter } from '@/features/shipping/repositories/shipping-provider';
import type { MockDatabase } from '@/infrastructure/repositories/mock/mock-database';
import type { MockRuntime } from '@/infrastructure/repositories/mock/mock-runtime';
import { onlyDigits } from '@/shared/utils/document';

/** Mock lookup resolves only postal codes present in the address seeds. */
export class MockAddressLookupAdapter implements AddressLookupAdapter {
  constructor(
    private readonly database: MockDatabase,
    private readonly runtime: MockRuntime,
  ) {}

  async lookup(postalCode: string): Promise<AddressLookup | null> {
    await this.runtime.delay();
    const normalized = onlyDigits(postalCode);
    const addresses = await this.database.read('addresses');
    const match = addresses.find((address) => address.postalCode === normalized);
    if (!match) return null;
    return {
      postalCode: normalized,
      street: match.street,
      neighborhood: match.neighborhood,
      city: match.city,
      state: match.state,
    };
  }
}

/**
 * Backend proxy for a postal-code service (ViaCEP, Correios). Proxying keeps rate limits,
 * caching and provider swaps on the server.
 */
export class HttpAddressLookupAdapter implements AddressLookupAdapter {
  constructor(private readonly http: HttpClient) {}

  async lookup(postalCode: string): Promise<AddressLookup | null> {
    try {
      const response = await this.http.request(`/addresses/lookup/${onlyDigits(postalCode)}`, {
        schema: dataResponseSchema(z.union([addressLookupSchema, z.null()])),
      });
      return response.data;
    } catch (error) {
      if (isAppErrorWithCode(error, 'NOT_FOUND')) return null;
      throw error;
    }
  }
}
