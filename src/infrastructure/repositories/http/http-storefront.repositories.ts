import { z } from 'zod';

import { dataResponseSchema, paginatedResponseSchema } from '@/core/api/api-contracts';
import type { HttpClient } from '@/core/api/http-client';
import {
  brandSchema,
  categorySchema,
  manufacturerSchema,
} from '@/features/catalog/models/catalog.schema';
import type { CatalogRepository } from '@/features/catalog/repositories/catalog.repository';
import { bannerSchema, benefitSchema, homeSectionSchema } from '@/features/home/models/home.schema';
import type { HomeRepository } from '@/features/home/repositories/home.repository';
import { productSchema, type ProductQuery } from '@/features/products/models/product.schema';
import { reviewSchema } from '@/features/products/models/review.schema';
import type { StockAlertRequest } from '@/features/products/models/stock-alert.schema';
import type { ProductRepository } from '@/features/products/repositories/product.repository';
import type { StockAlertRepository } from '@/features/products/repositories/stock-alert.repository';
import {
  faqItemSchema,
  institutionalPageSchema,
  navigationSchema,
  storeSettingsSchema,
  whatsAppChannelSchema,
} from '@/features/store/models/store-settings.schema';
import type { StoreRepository } from '@/features/store/repositories/store.repository';

const facetOptionSchema = z.object({ value: z.string(), label: z.string(), count: z.number() });

const productListResponseSchema = paginatedResponseSchema(productSchema).extend({
  facets: z.object({
    brands: z.array(facetOptionSchema),
    manufacturers: z.array(facetOptionSchema),
    flavors: z.array(facetOptionSchema),
    netWeights: z.array(facetOptionSchema),
    formats: z.array(facetOptionSchema),
    subcategories: z.array(facetOptionSchema),
    priceRangeInCents: z.object({ min: z.number(), max: z.number() }),
  }),
});

const homeResponseSchema = dataResponseSchema(
  z.object({
    sections: z.array(homeSectionSchema),
    heroBanners: z.array(bannerSchema),
    secondaryBanners: z.array(bannerSchema),
    benefits: z.array(benefitSchema),
    brands: z.array(brandSchema),
    shelves: z.record(z.string(), z.array(productSchema)),
  }),
);

/** Serializes the query with explicit, stable parameter names for GET /products. */
function toProductQueryParams(query: ProductQuery) {
  return {
    q: query.search,
    category: query.categorySlug,
    subcategory: query.subcategorySlug,
    brand: query.brandSlugs,
    manufacturer: query.manufacturerIds,
    minPrice: query.minPriceInCents,
    maxPrice: query.maxPriceInCents,
    availability: query.availability,
    onSale: query.onSale,
    flavor: query.flavors,
    netWeight: query.netWeights,
    format: query.formats,
    flag: query.flag,
    ids: query.ids,
    sort: query.sort,
    page: query.page,
    pageSize: query.pageSize,
  };
}

export class HttpProductRepository implements ProductRepository {
  constructor(private readonly http: HttpClient) {}

  list(query: ProductQuery, signal?: AbortSignal) {
    const path = query.search ? '/search' : '/products';
    return this.http.request(path, {
      query: toProductQueryParams(query),
      schema: productListResponseSchema,
      signal,
    });
  }

  async getBySlug(slug: string) {
    const response = await this.http.request(`/products/${encodeURIComponent(slug)}`, {
      schema: dataResponseSchema(productSchema),
    });
    return response.data;
  }

  async listRelated(productId: string, limit: number) {
    const response = await this.http.request(`/products/${encodeURIComponent(productId)}/related`, {
      query: { limit },
      schema: dataResponseSchema(z.array(productSchema)),
    });
    return response.data;
  }

  async listReviews(productId: string) {
    const response = await this.http.request(`/products/${encodeURIComponent(productId)}/reviews`, {
      schema: dataResponseSchema(z.array(reviewSchema)),
    });
    return response.data;
  }
}

export class HttpCatalogRepository implements CatalogRepository {
  constructor(private readonly http: HttpClient) {}

  async listCategories() {
    const response = await this.http.request('/categories', {
      schema: dataResponseSchema(z.array(categorySchema)),
    });
    return response.data;
  }

  async listBrands() {
    const response = await this.http.request('/brands', {
      schema: dataResponseSchema(z.array(brandSchema)),
    });
    return response.data;
  }

  async listManufacturers() {
    const response = await this.http.request('/manufacturers', {
      schema: dataResponseSchema(z.array(manufacturerSchema)),
    });
    return response.data;
  }
}

export class HttpHomeRepository implements HomeRepository {
  constructor(private readonly http: HttpClient) {}

  async getHomeContent() {
    const response = await this.http.request('/home', { schema: homeResponseSchema });
    return response.data;
  }
}

export class HttpStoreRepository implements StoreRepository {
  constructor(private readonly http: HttpClient) {}

  async getSettings() {
    const response = await this.http.request('/store/settings', {
      schema: dataResponseSchema(storeSettingsSchema),
    });
    return response.data;
  }

  async getNavigation() {
    const response = await this.http.request('/store/navigation', {
      schema: dataResponseSchema(navigationSchema),
    });
    return response.data;
  }

  async listFaq() {
    const response = await this.http.request('/store/faq', {
      schema: dataResponseSchema(z.array(faqItemSchema)),
    });
    return response.data;
  }

  async getInstitutionalPage(slug: string) {
    const response = await this.http.request(`/store/pages/${encodeURIComponent(slug)}`, {
      schema: dataResponseSchema(institutionalPageSchema),
    });
    return response.data;
  }

  async listInstitutionalPageSlugs() {
    const response = await this.http.request('/store/pages', {
      schema: dataResponseSchema(z.array(institutionalPageSchema.pick({ slug: true }))),
    });
    return response.data.map((page) => page.slug);
  }

  async subscribeNewsletter(email: string) {
    await this.http.request('/newsletter/subscriptions', {
      method: 'POST',
      body: { email, consent: true },
      schema: z.unknown(),
    });
  }

  async listWhatsAppChannels() {
    const response = await this.http.request('/store/whatsapp-channels', {
      schema: dataResponseSchema(z.array(whatsAppChannelSchema)),
    });
    return response.data;
  }
}

export class HttpStockAlertRepository implements StockAlertRepository {
  constructor(private readonly http: HttpClient) {}

  async subscribe(request: StockAlertRequest) {
    await this.http.request('/stock-alerts', {
      method: 'POST',
      body: request,
      schema: z.unknown(),
    });
  }
}
