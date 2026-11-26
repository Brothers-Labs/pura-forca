import type { Tables } from '@/shared/types/database.types';

import { toCategory } from './catalog.mapper';
import { selectDefaultVariant, toInventory, toProduct, type ProductRow, type VariantRow } from './product.mapper';

const timestamp = '2026-11-25T12:00:00+00:00';

const category: Tables<'categories'> = {
  id: 'cat-1',
  slug: 'creatina',
  name: 'Creatina',
  description: null,
  parent_id: null,
  position: 2,
  active: true,
  image_url: null,
};

function variant(overrides: Partial<VariantRow> = {}): VariantRow {
  return {
    id: 'var-1',
    product_id: 'prd-1',
    sku: 'PF-CRT-300',
    name: '300g',
    attributes: { size: '300g' },
    price_cents: 9990,
    compare_at_price_cents: 11990,
    weight_grams: 350,
    height_cm: 15,
    width_cm: 10,
    length_cm: 10,
    active: true,
    inventory: { variant_id: 'var-1', on_hand: 20, reserved: 5, updated_at: timestamp },
    ...overrides,
  };
}

function productRow(overrides: Partial<ProductRow> = {}): ProductRow {
  return {
    id: 'prd-1',
    slug: 'creatina-300g',
    name: 'Creatina 300g',
    short_description: 'Creatina monohidratada.',
    description: null,
    brand_id: 'brand-1',
    manufacturer_id: 'man-1',
    category_id: 'cat-1',
    manufacturer_url: null,
    authenticity_verified: false,
    featured: true,
    new_release: false,
    best_seller: true,
    active: true,
    nutrition_facts: {},
    specifications: { format: 'powder', netWeight: '300g', ingredients: 'Creatina monohidratada', tags: ['creatina'] },
    seo_title: null,
    seo_description: null,
    created_at: timestamp,
    updated_at: timestamp,
    product_variants: [variant()],
    product_images: [
      { id: 'img-2', product_id: 'prd-1', url: 'b.webp', alt: null, position: 2 },
      { id: 'img-1', product_id: 'prd-1', url: 'a.webp', alt: 'Frente', position: 1 },
    ],
    brands: { id: 'brand-1', slug: 'max-titanium', name: 'Max Titanium', manufacturer_id: 'man-1', logo_url: null, active: true },
    manufacturers: { id: 'man-1', name: 'Max Titanium', website_url: null, active: true },
    categories: category,
    ...overrides,
  };
}

describe('supabase product mapper', () => {
  it('derives price, SKU, stock and dimensions from the default variant', () => {
    const product = toProduct(productRow());
    expect(product).toMatchObject({
      sku: 'PF-CRT-300',
      pricing: { currency: 'BRL', priceInCents: 9990, compareAtPriceInCents: 11990 },
      inventory: { availableQuantity: 15, status: 'in_stock' },
      dimensions: { weightInGrams: 350, heightInCm: 15 },
      brandSlug: 'max-titanium',
      categorySlug: 'creatina',
      variants: [],
      labelContent: { ingredients: 'Creatina monohidratada' },
      tags: ['creatina'],
    });
    expect(product?.images.map((image) => image.url)).toEqual(['a.webp', 'b.webp']);
    expect(product?.images[1]?.alt).toBe('Creatina 300g');
  });

  it('exposes variants only when there is a real choice', () => {
    const product = toProduct(
      productRow({
        product_variants: [
          variant({ id: 'v-choc', attributes: { flavor: 'Chocolate' }, price_cents: 14990 }),
          variant({ id: 'v-van', attributes: { flavor: 'Baunilha' }, price_cents: 13990, inventory: null }),
        ],
      }),
    );
    expect(product?.variants.map((item) => item.attributes.flavor)).toEqual(['Chocolate', 'Baunilha']);
    expect(product?.pricing.priceInCents).toBe(13990);
    expect(product?.inventory.availableQuantity).toBe(15);
  });

  it('skips products without an active variant or category instead of inventing data', () => {
    expect(toProduct(productRow({ product_variants: [variant({ active: false })] }))).toBeNull();
    expect(toProduct(productRow({ categories: null }))).toBeNull();
  });

  it('tolerates malformed jsonb', () => {
    const product = toProduct(productRow({ specifications: { format: 'liquid-gold', servings: 'many' } }));
    expect(product?.specifications.format).toBe('powder');
    expect(product?.specifications.servings).toBeNull();
  });

  it('computes availability as on_hand minus reserved', () => {
    expect(toInventory({ variant_id: 'v', on_hand: 3, reserved: 3, updated_at: timestamp })).toEqual({
      availableQuantity: 0,
      status: 'out_of_stock',
    });
    expect(toInventory(null).status).toBe('out_of_stock');
    expect(selectDefaultVariant([])).toBeNull();
  });

  it('maps categories into the menu only for active roots', () => {
    expect(toCategory(category).showInMenu).toBe(true);
    expect(toCategory({ ...category, parent_id: 'cat-0' }).showInMenu).toBe(false);
  });
});
