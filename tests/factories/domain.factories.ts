import type { CartItem } from '@/features/cart/models/cart.types';
import type { Coupon } from '@/features/coupons/models/coupon.schema';
import type { Product } from '@/features/products/models/product.schema';

export function buildCoupon(overrides: Partial<Coupon> = {}): Coupon {
  return {
    id: 'coupon_test',
    code: 'TESTE10',
    description: 'Cupom de teste',
    type: 'percentage',
    origin: 'store',
    discount: { percentage: 10, fixedAmountInCents: null },
    minimumOrderInCents: null,
    maximumDiscountInCents: null,
    usageLimit: null,
    usageCount: 0,
    usageLimitPerCustomer: null,
    firstPurchaseOnly: false,
    partnerId: null,
    campaignName: null,
    eligibleCategoryIds: [],
    eligibleProductIds: [],
    eligibleManufacturerIds: [],
    combinableWithPromotions: true,
    stackable: false,
    salesChannel: 'all',
    active: true,
    startsAt: null,
    expiresAt: null,
    ...overrides,
  };
}

export function buildCartItem(overrides: Partial<CartItem> = {}): CartItem {
  return {
    id: 'prd_test',
    productId: 'prd_test',
    variantId: null,
    slug: 'produto-teste',
    sku: 'PF-TEST',
    name: 'Produto teste',
    variantName: null,
    brandName: 'Marca',
    imageUrl: null,
    categoryId: 'cat_test',
    manufacturerId: 'manufacturer_test',
    unitPriceInCents: 10000,
    compareAtPriceInCents: null,
    quantity: 1,
    maxQuantity: 10,
    addedAt: '2026-11-25T12:00:00.000Z',
    ...overrides,
  };
}

export function buildProduct(overrides: Partial<Product> = {}): Product {
  return {
    id: 'prd_test',
    sku: 'PF-TEST',
    slug: 'produto-teste',
    name: 'Produto teste',
    shortDescription: 'Descrição curta',
    description: 'Descrição',
    brandId: 'brand_test',
    brandName: 'Marca Teste',
    brandSlug: 'marca-teste',
    manufacturerId: 'manufacturer_test',
    manufacturerName: 'Fabricante Teste',
    categoryId: 'cat_test',
    categoryName: 'Categoria',
    categorySlug: 'categoria',
    subcategoryId: null,
    pricing: { currency: 'BRL', priceInCents: 10000, compareAtPriceInCents: null },
    inventory: { availableQuantity: 10, status: 'in_stock' },
    images: [],
    variants: [],
    dimensions: { weightInGrams: 500, heightInCm: 10, widthInCm: 10, lengthInCm: 10 },
    specifications: { netWeight: '300g', format: 'powder', flavor: null, servings: 30 },
    nutritionFacts: null,
    labelContent: { ingredients: null, usage: null, warnings: null },
    authenticity: {
      verified: false,
      manufacturerUrl: null,
      originDescription: null,
      batchInformation: null,
    },
    flags: { featured: false, newRelease: false, bestSeller: false, active: true },
    salesCount: 0,
    tags: [],
    seo: { title: 'Produto teste', description: 'Produto teste' },
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
    ...overrides,
  };
}
