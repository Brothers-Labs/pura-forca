import type { z } from 'zod';

import {
  brandSchema,
  categorySchema,
  manufacturerSchema,
} from '@/features/catalog/models/catalog.schema';
import { couponSchema } from '@/features/coupons/models/coupon.schema';
import { bannerSchema, benefitSchema, homeSectionSchema } from '@/features/home/models/home.schema';
import { partnerSchema } from '@/features/partners/models/partner.schema';
import { productRecordSchema } from '@/features/products/models/product.schema';
import { promotionSchema } from '@/features/products/models/promotion.schema';
import { whatsAppChannelSchema } from '@/features/store/models/store-settings.schema';

import type { AdminEntityMap, AdminResource } from '../repositories/admin.repository';

export const adminResourceSchemas: {
  readonly [Resource in AdminResource]: z.ZodType<AdminEntityMap[Resource]>;
} = {
  products: productRecordSchema,
  categories: categorySchema,
  brands: brandSchema,
  manufacturers: manufacturerSchema,
  banners: bannerSchema,
  benefits: benefitSchema,
  homeSections: homeSectionSchema,
  coupons: couponSchema,
  promotions: promotionSchema,
  partners: partnerSchema,
  whatsAppChannels: whatsAppChannelSchema,
};
