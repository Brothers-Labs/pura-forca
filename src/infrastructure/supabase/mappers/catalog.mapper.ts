import type { Brand, Category, Manufacturer } from '@/features/catalog/models/catalog.schema';
import type { Tables } from '@/shared/types/database.types';

const STORE_NAME = 'Pura Força Suplementos';

export function toCategory(row: Tables<'categories'>): Category {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    description: row.description,
    parentId: row.parent_id,
    position: row.position,
    // The schema has no menu flag: active root categories form the horizontal menu.
    showInMenu: row.parent_id === null && row.active,
    active: row.active,
    seo: {
      title: `${row.name} | ${STORE_NAME}`,
      description: row.description ?? `${row.name} na ${STORE_NAME}.`,
    },
  };
}

export function toBrand(row: Tables<'brands'>, position: number): Brand {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    manufacturerId: row.manufacturer_id ?? '',
    logoUrl: row.logo_url,
    featured: row.active,
    position,
    active: row.active,
  };
}

export function toManufacturer(row: Tables<'manufacturers'>): Manufacturer {
  return {
    id: row.id,
    name: row.name,
    website: row.website_url,
    country: 'BR',
    // Partnerships are never inferred: only documented data may set this flag.
    partnershipVerified: false,
    active: row.active,
  };
}
