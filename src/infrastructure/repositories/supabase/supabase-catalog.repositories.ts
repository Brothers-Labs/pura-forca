import { paginate } from '@/core/api/api-contracts';
import { AppError } from '@/core/errors/app-error';
import type { CatalogRepository } from '@/features/catalog/repositories/catalog.repository';
import type { Product, ProductQuery } from '@/features/products/models/product.schema';
import type { ProductListResult, ProductRepository } from '@/features/products/repositories/product.repository';
import { DEFAULT_PAGE_SIZE, queryProducts } from '@/features/products/utils/product-query';
import { selectRelatedProducts } from '@/features/products/utils/related-products';
import type { PuraForcaSupabaseClient } from '@/infrastructure/supabase/supabase-client';
import { unwrap } from '@/infrastructure/supabase/supabase-errors';
import { toBrand, toCategory, toManufacturer } from '@/infrastructure/supabase/mappers/catalog.mapper';
import { PRODUCT_SELECT, toProducts, type ProductRow } from '@/infrastructure/supabase/mappers/product.mapper';

/**
 * Reviews are granted per column: customer_id and order_item_id stay private, so selecting
 * "*" is rejected by PostgreSQL. Keep this list aligned with the grants in the baseline.
 */
const PUBLIC_REVIEW_COLUMNS =
  'id, product_id, rating, title, comment, display_name, verified_purchase, status, created_at';

export class SupabaseCatalogRepository implements CatalogRepository {
  constructor(private readonly client: PuraForcaSupabaseClient) {}

  async listCategories() {
    const rows = unwrap(await this.client.from('categories').select('*').eq('active', true).order('position'));
    return rows.map(toCategory);
  }

  async listBrands() {
    const rows = unwrap(await this.client.from('brands').select('*').eq('active', true).order('name'));
    return rows.map((row, index) => toBrand(row, index + 1));
  }

  async listManufacturers() {
    const rows = unwrap(await this.client.from('manufacturers').select('*').eq('active', true).order('name'));
    return rows.map(toManufacturer);
  }
}

/**
 * Initial implementation loads the active catalog (bounded by PostgREST max_rows) and reuses
 * the domain query engine for filters and facets. Replace with a SQL/RPC search when the
 * catalog outgrows a few hundred products (see docs/ROADMAP.md).
 */
export class SupabaseProductRepository implements ProductRepository {
  constructor(private readonly client: PuraForcaSupabaseClient) {}

  async loadActiveProducts(): Promise<Product[]> {
    const rows = unwrap(
      await this.client
        .from('products')
        .select(PRODUCT_SELECT)
        .eq('active', true)
        .overrideTypes<ProductRow[], { merge: false }>(),
    );
    return toProducts(rows);
  }

  async list(query: ProductQuery): Promise<ProductListResult> {
    const [products, categories] = await Promise.all([
      this.loadActiveProducts(),
      this.client.from('categories').select('*').eq('active', true).then(unwrap),
    ]);
    const { items, facets } = queryProducts(products, query, categories.map(toCategory));
    return { ...paginate(items, { page: query.page ?? 1, pageSize: query.pageSize ?? DEFAULT_PAGE_SIZE }), facets };
  }

  async getBySlug(slug: string) {
    const rows = unwrap(
      await this.client
        .from('products')
        .select(PRODUCT_SELECT)
        .eq('slug', slug)
        .eq('active', true)
        .limit(1)
        .overrideTypes<ProductRow[], { merge: false }>(),
    );
    const [product] = toProducts(rows);
    if (!product) throw new AppError('PRODUCT_NOT_FOUND');
    return product;
  }

  async listRelated(productId: string, limit: number) {
    return selectRelatedProducts(await this.loadActiveProducts(), productId, limit);
  }

  async listReviews(productId: string) {
    const rows = unwrap(
      await this.client
        .from('reviews')
        .select(PUBLIC_REVIEW_COLUMNS)
        .eq('product_id', productId)
        .eq('status', 'approved')
        .order('created_at', { ascending: false }),
    );
    return rows.map((row) => ({
      id: row.id,
      productId: row.product_id,
      authorName: row.display_name ?? 'Cliente',
      rating: row.rating,
      title: row.title ?? 'Avaliação',
      comment: row.comment ?? '',
      verifiedPurchase: row.verified_purchase,
      status: 'approved' as const,
      isDemonstration: false,
      createdAt: row.created_at,
    }));
  }
}
