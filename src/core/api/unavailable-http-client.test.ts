import { z } from 'zod';

import { unavailableHttpClient } from './unavailable-http-client';

describe('unavailable REST client', () => {
  it.each(['/orders', '/coupons/validate', '/admin/products'])(
    'rejects %s explicitly when the domain is not served by Supabase',
    async (path) => {
      await expect(
        unavailableHttpClient.request(path, { schema: z.unknown() }),
      ).rejects.toMatchObject({ code: 'NOT_IMPLEMENTED' });
    },
  );
});
