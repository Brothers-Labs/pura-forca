import { z } from 'zod';

import {
  isoDateTimeSchema,
  moneyInCentsSchema,
  seoSchema,
  slugSchema,
} from '@/shared/models/common.schema';

export const inventoryStatusSchema = z.enum(['in_stock', 'low_stock', 'out_of_stock', 'preorder']);
export type InventoryStatus = z.infer<typeof inventoryStatusSchema>;

export const inventorySchema = z.object({
  availableQuantity: z.number().int().min(0),
  status: inventoryStatusSchema,
});
export type Inventory = z.infer<typeof inventorySchema>;

export const productPricingSchema = z.object({
  currency: z.literal('BRL'),
  priceInCents: moneyInCentsSchema,
  compareAtPriceInCents: moneyInCentsSchema.nullable(),
});
export type ProductPricing = z.infer<typeof productPricingSchema>;

export const productImageSchema = z.object({
  id: z.string().min(1),
  url: z.string().min(1),
  alt: z.string().min(1),
  position: z.number().int().min(1),
});
export type ProductImage = z.infer<typeof productImageSchema>;

export const productFormatSchema = z.enum([
  'powder',
  'capsule',
  'tablet',
  'liquid',
  'bar',
  'gummy',
  'accessory',
]);
export type ProductFormat = z.infer<typeof productFormatSchema>;

export const productSpecificationSchema = z.object({
  netWeight: z.string().min(1),
  format: productFormatSchema,
  flavor: z.string().nullable(),
  servings: z.number().int().positive().nullable(),
});
export type ProductSpecification = z.infer<typeof productSpecificationSchema>;

export const nutritionFactItemSchema = z.object({
  name: z.string().min(1),
  amount: z.string().min(1),
  dailyValuePercentage: z.number().min(0).nullable(),
});

export const productNutritionFactsSchema = z.object({
  servingSize: z.string().min(1),
  servingsPerContainer: z.number().int().positive(),
  items: z.array(nutritionFactItemSchema),
  source: z.string().min(1),
});
export type ProductNutritionFacts = z.infer<typeof productNutritionFactsSchema>;

export const productLabelContentSchema = z.object({
  ingredients: z.string().nullable(),
  usage: z.string().nullable(),
  warnings: z.string().nullable(),
});
export type ProductLabelContent = z.infer<typeof productLabelContentSchema>;

export const productAuthenticitySchema = z.object({
  verified: z.boolean(),
  manufacturerUrl: z.url().nullable(),
  originDescription: z.string().nullable(),
  batchInformation: z.string().nullable(),
});
export type ProductAuthenticity = z.infer<typeof productAuthenticitySchema>;

export const productFlagsSchema = z.object({
  featured: z.boolean(),
  newRelease: z.boolean(),
  bestSeller: z.boolean(),
  active: z.boolean(),
});
export type ProductFlags = z.infer<typeof productFlagsSchema>;
export type ProductFlagName = Exclude<keyof ProductFlags, 'active'>;

export const productDimensionsSchema = z.object({
  weightInGrams: z.number().int().positive(),
  heightInCm: z.number().positive(),
  widthInCm: z.number().positive(),
  lengthInCm: z.number().positive(),
});
export type ProductDimensions = z.infer<typeof productDimensionsSchema>;

export const productVariantSchema = z.object({
  id: z.string().min(1),
  productId: z.string().min(1),
  sku: z.string().min(1),
  name: z.string().min(1),
  attributes: z.object({
    flavor: z.string().nullable(),
    size: z.string().nullable(),
  }),
  priceInCents: moneyInCentsSchema.nullable(),
  inventory: inventorySchema,
  active: z.boolean(),
});
export type ProductVariant = z.infer<typeof productVariantSchema>;

/** Shape stored in products.json; variants live in product-variants.json. */
export const productRecordSchema = z.object({
  id: z.string().min(1),
  sku: z.string().min(1),
  slug: slugSchema,
  name: z.string().min(1),
  shortDescription: z.string().min(1),
  description: z.string().min(1),
  brandId: z.string().min(1),
  manufacturerId: z.string().min(1),
  categoryId: z.string().min(1),
  subcategoryId: z.string().nullable(),
  pricing: productPricingSchema,
  inventory: inventorySchema,
  images: z.array(productImageSchema),
  dimensions: productDimensionsSchema,
  specifications: productSpecificationSchema,
  nutritionFacts: productNutritionFactsSchema.nullable(),
  labelContent: productLabelContentSchema,
  authenticity: productAuthenticitySchema,
  flags: productFlagsSchema,
  salesCount: z.number().int().min(0),
  tags: z.array(z.string()),
  seo: seoSchema,
  createdAt: isoDateTimeSchema,
  updatedAt: isoDateTimeSchema,
});
export type ProductRecord = z.infer<typeof productRecordSchema>;

export const productSchema = productRecordSchema.extend({
  variants: z.array(productVariantSchema),
  brandName: z.string().min(1),
  brandSlug: slugSchema,
  manufacturerName: z.string().min(1),
  categoryName: z.string().min(1),
  categorySlug: slugSchema,
});
export type Product = z.infer<typeof productSchema>;

export const productSortSchema = z.enum([
  'relevance',
  'price_asc',
  'price_desc',
  'best_sellers',
  'newest',
  'name_asc',
]);
export type ProductSort = z.infer<typeof productSortSchema>;

export const availabilityFilterSchema = z.enum(['all', 'in_stock']);

export const productQuerySchema = z.object({
  search: z.string().trim().max(120).optional(),
  categorySlug: z.string().optional(),
  subcategorySlug: z.string().optional(),
  brandSlugs: z.array(z.string()).optional(),
  manufacturerIds: z.array(z.string()).optional(),
  minPriceInCents: z.number().int().min(0).optional(),
  maxPriceInCents: z.number().int().min(0).optional(),
  availability: availabilityFilterSchema.optional(),
  onSale: z.boolean().optional(),
  flavors: z.array(z.string()).optional(),
  netWeights: z.array(z.string()).optional(),
  formats: z.array(productFormatSchema).optional(),
  flag: z.enum(['featured', 'newRelease', 'bestSeller']).optional(),
  ids: z.array(z.string()).optional(),
  sort: productSortSchema.optional(),
  page: z.number().int().min(1).optional(),
  pageSize: z.number().int().min(1).max(60).optional(),
});
export type ProductQuery = z.infer<typeof productQuerySchema>;

export interface ProductFacetOption {
  readonly value: string;
  readonly label: string;
  readonly count: number;
}

export interface ProductFacets {
  readonly brands: readonly ProductFacetOption[];
  readonly manufacturers: readonly ProductFacetOption[];
  readonly flavors: readonly ProductFacetOption[];
  readonly netWeights: readonly ProductFacetOption[];
  readonly formats: readonly ProductFacetOption[];
  readonly subcategories: readonly ProductFacetOption[];
  readonly priceRangeInCents: { readonly min: number; readonly max: number };
}
