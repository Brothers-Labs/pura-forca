import { z } from 'zod';

import { isoDateTimeSchema } from '@/shared/models/common.schema';

/**
 * Commercial campaign grouping products that carry a compare-at price.
 * Prices themselves remain on the product so the backend stays the single source of truth.
 */
export const promotionSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  description: z.string().min(1),
  productIds: z.array(z.string()),
  categoryIds: z.array(z.string()),
  active: z.boolean(),
  startsAt: isoDateTimeSchema.nullable(),
  endsAt: isoDateTimeSchema.nullable(),
});
export type Promotion = z.infer<typeof promotionSchema>;
