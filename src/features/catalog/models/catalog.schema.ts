import { z } from 'zod';

import { seoSchema, slugSchema } from '@/shared/models/common.schema';

export const categorySchema = z.object({
  id: z.string().min(1),
  slug: slugSchema,
  name: z.string().min(1),
  description: z.string().nullable(),
  parentId: z.string().nullable(),
  position: z.number().int().min(0),
  showInMenu: z.boolean(),
  active: z.boolean(),
  seo: seoSchema,
});
export type Category = z.infer<typeof categorySchema>;

export const manufacturerSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  website: z.url().nullable(),
  country: z.string().min(2),
  /** True only when the commercial relationship has been documented. */
  partnershipVerified: z.boolean(),
  active: z.boolean(),
});
export type Manufacturer = z.infer<typeof manufacturerSchema>;

export const brandSchema = z.object({
  id: z.string().min(1),
  slug: slugSchema,
  name: z.string().min(1),
  manufacturerId: z.string().min(1),
  logoUrl: z.string().nullable(),
  featured: z.boolean(),
  position: z.number().int().min(0),
  active: z.boolean(),
});
export type Brand = z.infer<typeof brandSchema>;
