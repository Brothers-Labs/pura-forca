import { z } from 'zod';

import { isoDateTimeSchema } from '@/shared/models/common.schema';

export const bannerActionSchema = z.object({
  type: z.enum(['category', 'product', 'brand', 'search', 'offers', 'internal']),
  target: z.string().min(1),
});
export type BannerAction = z.infer<typeof bannerActionSchema>;

export const bannerSchema = z.object({
  id: z.string().min(1),
  placement: z.enum(['hero', 'secondary']),
  title: z.string().min(1),
  subtitle: z.string().nullable(),
  desktopImage: z.string().nullable(),
  mobileImage: z.string().nullable(),
  productImage: z.string().nullable(),
  imageAlt: z.string().min(1),
  buttonLabel: z.string().min(1),
  action: bannerActionSchema,
  position: z.number().int().min(1),
  active: z.boolean(),
  startsAt: isoDateTimeSchema.nullable(),
  endsAt: isoDateTimeSchema.nullable(),
});
export type Banner = z.infer<typeof bannerSchema>;

export const benefitIconSchema = z.enum([
  'original',
  'delivery',
  'installments',
  'secure',
  'support',
]);
export type BenefitIcon = z.infer<typeof benefitIconSchema>;

export const benefitSchema = z.object({
  id: z.string().min(1),
  icon: benefitIconSchema,
  title: z.string().min(1),
  description: z.string().min(1),
  position: z.number().int().min(1),
  active: z.boolean(),
});
export type Benefit = z.infer<typeof benefitSchema>;

export const productSourceSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('flag'), flag: z.enum(['featured', 'newRelease', 'bestSeller']) }),
  z.object({ type: z.literal('on_sale') }),
  z.object({ type: z.literal('manual'), productIds: z.array(z.string()) }),
]);
export type ProductSource = z.infer<typeof productSourceSchema>;

const sectionBaseSchema = z.object({
  id: z.string().min(1),
  position: z.number().int().min(1),
  enabled: z.boolean(),
});

export const homeSectionSchema = z.discriminatedUnion('type', [
  sectionBaseSchema.extend({ type: z.literal('hero') }),
  sectionBaseSchema.extend({ type: z.literal('benefits') }),
  sectionBaseSchema.extend({ type: z.literal('secondary_banners') }),
  sectionBaseSchema.extend({
    type: z.literal('product_shelf'),
    title: z.string().min(1),
    productSource: productSourceSchema,
    limit: z.number().int().min(1).max(20),
    viewAllHref: z.string().nullable(),
  }),
  sectionBaseSchema.extend({ type: z.literal('brands'), title: z.string().min(1) }),
  sectionBaseSchema.extend({
    type: z.literal('partners_cta'),
    title: z.string().min(1),
    description: z.string().min(1),
    buttonLabel: z.string().min(1),
    href: z.string().min(1),
  }),
]);
export type HomeSection = z.infer<typeof homeSectionSchema>;
export type HomeSectionType = HomeSection['type'];
