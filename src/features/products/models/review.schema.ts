import { z } from 'zod';

import { isoDateTimeSchema } from '@/shared/models/common.schema';

export const reviewSchema = z.object({
  id: z.string().min(1),
  productId: z.string().min(1),
  authorName: z.string().min(1),
  rating: z.number().int().min(1).max(5),
  title: z.string().min(1),
  comment: z.string().min(1),
  verifiedPurchase: z.boolean(),
  status: z.enum(['approved', 'pending', 'rejected']),
  /** Demo reviews are never exposed in structured data. */
  isDemonstration: z.boolean(),
  createdAt: isoDateTimeSchema,
});
export type Review = z.infer<typeof reviewSchema>;

export interface ReviewSummary {
  readonly averageRating: number;
  readonly totalReviews: number;
}
