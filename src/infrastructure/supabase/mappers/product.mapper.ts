import { z } from 'zod';

import {
  productFormatSchema,
  productNutritionFactsSchema,
  type Inventory,
  type InventoryStatus,
  type Product,
  type ProductVariant,
} from '@/features/products/models/product.schema';
import type { Json, Tables } from '@/shared/types/database.types';

const LOW_STOCK_THRESHOLD = 10;
const STORE_NAME = 'Pura Força Suplementos';

export type VariantRow = Tables<'product_variants'> & { inventory: Tables<'inventory'> | null };

export type ProductRow = Tables<'products'> & {
  product_variants: VariantRow[];
  product_images: Tables<'product_images'>[];
  brands: Tables<'brands'> | null;
  manufacturers: Tables<'manufacturers'> | null;
  categories: Tables<'categories'> | null;
};

/** Selection string matching ProductRow; keep both in sync. */
export const PRODUCT_SELECT =
  '*, product_variants(*, inventory(*)), product_images(*), brands(*), manufacturers(*), categories!products_category_id_fkey(*)';

/** Free-form jsonb is parsed defensively: unknown keys are ignored, bad values dropped. */
const specificationsSchema = z
  .object({
    netWeight: z.string().optional().catch(undefined),
    format: productFormatSchema.optional().catch(undefined),
    flavor: z.string().nullable().optional().catch(undefined),
    servings: z.number().int().positive().nullable().optional().catch(undefined),
    ingredients: z.string().nullable().optional().catch(undefined),
    usage: z.string().nullable().optional().catch(undefined),
    warnings: z.string().nullable().optional().catch(undefined),
    originDescription: z.string().nullable().optional().catch(undefined),
    batchInformation: z.string().nullable().optional().catch(undefined),
    tags: z.array(z.string()).optional().catch(undefined),
  })
  .catch({});

const variantAttributesSchema = z
  .object({
    flavor: z.string().nullable().optional().catch(undefined),
    size: z.string().nullable().optional().catch(undefined),
  })
  .catch({});

function parseJson<TSchema extends z.ZodType>(schema: TSchema, value: Json): z.infer<TSchema> {
  return schema.parse(value);
}

export function toInventory(row: Tables<'inventory'> | null): Inventory {
  const availableQuantity = Math.max(0, (row?.on_hand ?? 0) - (row?.reserved ?? 0));
  const status: InventoryStatus =
    availableQuantity === 0 ? 'out_of_stock' : availableQuantity < LOW_STOCK_THRESHOLD ? 'low_stock' : 'in_stock';
  return { availableQuantity, status };
}

function toVariant(row: VariantRow): ProductVariant {
  const attributes = parseJson(variantAttributesSchema, row.attributes);
  return {
    id: row.id,
    productId: row.product_id,
    sku: row.sku,
    name: row.name,
    attributes: { flavor: attributes.flavor ?? null, size: attributes.size ?? null },
    priceInCents: row.price_cents,
    inventory: toInventory(row.inventory),
    active: row.active,
  };
}

/** Lowest-priced active variant drives the listing price, SKU and dimensions. */
export function selectDefaultVariant(variants: readonly VariantRow[]): VariantRow | null {
  const active = variants.filter((variant) => variant.active);
  return [...active].sort((a, b) => a.price_cents - b.price_cents)[0] ?? null;
}

function sumInventory(variants: readonly ProductVariant[]): Inventory {
  const availableQuantity = variants.reduce((total, variant) => total + variant.inventory.availableQuantity, 0);
  return toInventory({ on_hand: availableQuantity, reserved: 0, updated_at: '', variant_id: '' });
}

/** Product-level stock: the sum of the active variants when there is a choice, else the default one. */
export function toProductInventory(variants: readonly VariantRow[]): Inventory {
  const activeVariants = variants.filter((variant) => variant.active);
  if (activeVariants.length > 1) return sumInventory(activeVariants.map(toVariant));
  return toInventory(selectDefaultVariant(variants)?.inventory ?? null);
}

/**
 * In the database price, SKU, stock and dimensions live on variants. The domain exposes
 * them at product level (from the default variant) and lists variants only when there is
 * a real choice to make (more than one active variant).
 */
export function toProduct(row: ProductRow): Product | null {
  const defaultVariant = selectDefaultVariant(row.product_variants);
  if (!defaultVariant || !row.categories) return null;

  const specifications = parseJson(specificationsSchema, row.specifications);
  const nutrition = productNutritionFactsSchema.safeParse(row.nutrition_facts);
  const activeVariants = row.product_variants.filter((variant) => variant.active).map(toVariant);
  const defaultAttributes = parseJson(variantAttributesSchema, defaultVariant.attributes);

  return {
    id: row.id,
    sku: defaultVariant.sku,
    slug: row.slug,
    name: row.name,
    shortDescription: row.short_description ?? row.name,
    description: row.description ?? row.short_description ?? row.name,
    brandId: row.brand_id ?? '',
    brandName: row.brands?.name ?? STORE_NAME,
    brandSlug: row.brands?.slug ?? 'pura-forca',
    manufacturerId: row.manufacturer_id ?? '',
    manufacturerName: row.manufacturers?.name ?? row.brands?.name ?? 'Fabricante não informado',
    categoryId: row.category_id,
    categoryName: row.categories.name,
    categorySlug: row.categories.slug,
    subcategoryId: null,
    pricing: {
      currency: 'BRL',
      priceInCents: defaultVariant.price_cents,
      compareAtPriceInCents: defaultVariant.compare_at_price_cents,
    },
    inventory: toProductInventory(row.product_variants),
    images: [...row.product_images]
      .sort((a, b) => a.position - b.position)
      .map((image) => ({ id: image.id, url: image.url, alt: image.alt ?? row.name, position: image.position })),
    variants: activeVariants.length > 1 ? activeVariants : [],
    dimensions: {
      weightInGrams: Math.max(1, defaultVariant.weight_grams),
      heightInCm: defaultVariant.height_cm ?? 10,
      widthInCm: defaultVariant.width_cm ?? 10,
      lengthInCm: defaultVariant.length_cm ?? 10,
    },
    specifications: {
      netWeight: specifications.netWeight ?? defaultAttributes.size ?? defaultVariant.name,
      format: specifications.format ?? 'powder',
      flavor: specifications.flavor ?? defaultAttributes.flavor ?? null,
      servings: specifications.servings ?? null,
    },
    nutritionFacts: nutrition.success ? nutrition.data : null,
    labelContent: {
      ingredients: specifications.ingredients ?? null,
      usage: specifications.usage ?? null,
      warnings: specifications.warnings ?? null,
    },
    authenticity: {
      verified: row.authenticity_verified,
      manufacturerUrl: row.manufacturer_url,
      originDescription: specifications.originDescription ?? null,
      batchInformation: specifications.batchInformation ?? null,
    },
    flags: {
      featured: row.featured,
      newRelease: row.new_release,
      bestSeller: row.best_seller,
      active: row.active,
    },
    salesCount: 0,
    tags: specifications.tags ?? [],
    seo: {
      title: row.seo_title ?? `${row.name} | ${STORE_NAME}`,
      description: row.seo_description ?? row.short_description ?? `${row.name} na ${STORE_NAME}.`,
    },
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function toProducts(rows: readonly ProductRow[]): Product[] {
  return rows.flatMap((row) => {
    const product = toProduct(row);
    return product ? [product] : [];
  });
}
