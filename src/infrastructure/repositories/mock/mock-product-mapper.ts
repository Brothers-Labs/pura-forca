import { AppError } from '@/core/errors/app-error';
import type { Brand, Category, Manufacturer } from '@/features/catalog/models/catalog.schema';
import type {
  Product,
  ProductRecord,
  ProductVariant,
} from '@/features/products/models/product.schema';

import type { MockDatabase } from './mock-database';

export interface ProductCatalogIndex {
  readonly brandsById: ReadonlyMap<string, Brand>;
  readonly manufacturersById: ReadonlyMap<string, Manufacturer>;
  readonly categoriesById: ReadonlyMap<string, Category>;
  readonly variantsByProductId: ReadonlyMap<string, readonly ProductVariant[]>;
}

function indexById<TEntity extends { readonly id: string }>(
  entities: readonly TEntity[],
): ReadonlyMap<string, TEntity> {
  return new Map(entities.map((entity) => [entity.id, entity]));
}

export function buildCatalogIndex(input: {
  readonly brands: readonly Brand[];
  readonly manufacturers: readonly Manufacturer[];
  readonly categories: readonly Category[];
  readonly variants: readonly ProductVariant[];
}): ProductCatalogIndex {
  const variantsByProductId = new Map<string, ProductVariant[]>();
  for (const variant of input.variants) {
    if (!variant.active) continue;
    const list = variantsByProductId.get(variant.productId) ?? [];
    list.push(variant);
    variantsByProductId.set(variant.productId, list);
  }
  return {
    brandsById: indexById(input.brands),
    manufacturersById: indexById(input.manufacturers),
    categoriesById: indexById(input.categories),
    variantsByProductId,
  };
}

export async function loadCatalogProducts(database: MockDatabase): Promise<Product[]> {
  const [records, variants, brands, manufacturers, categories] = await Promise.all([
    database.read('products'),
    database.read('productVariants'),
    database.read('brands'),
    database.read('manufacturers'),
    database.read('categories'),
  ]);
  const index = buildCatalogIndex({ brands, manufacturers, categories, variants });
  return records.map((record) => toProduct(record, index));
}

/** Emulates the backend join that produces the public Product DTO. */
export function toProduct(record: ProductRecord, index: ProductCatalogIndex): Product {
  const brand = index.brandsById.get(record.brandId);
  const manufacturer = index.manufacturersById.get(record.manufacturerId);
  const category = index.categoriesById.get(record.categoryId);
  if (!brand || !manufacturer || !category) {
    throw new AppError('INVALID_RESPONSE', undefined, {
      details: { productId: record.id, reason: 'broken relationship' },
    });
  }
  return {
    ...record,
    variants: [...(index.variantsByProductId.get(record.id) ?? [])],
    brandName: brand.name,
    brandSlug: brand.slug,
    manufacturerName: manufacturer.name,
    categoryName: category.name,
    categorySlug: category.slug,
  };
}
