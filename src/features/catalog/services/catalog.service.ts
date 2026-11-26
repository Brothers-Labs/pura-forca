import type { Brand, Category, Manufacturer } from '../models/catalog.schema';
import type { CatalogRepository } from '../repositories/catalog.repository';

/** Plain JSON so it can be prerendered into the static HTML and hydrated on the client. */
export interface CategoryTree {
  readonly all: readonly Category[];
  readonly roots: readonly Category[];
  readonly menu: readonly Category[];
}

export function buildCategoryTree(categories: readonly Category[]): CategoryTree {
  const sorted = [...categories].sort((a, b) => a.position - b.position);
  const roots = sorted.filter((category) => category.parentId === null);
  return {
    all: sorted,
    roots,
    menu: roots.filter((category) => category.showInMenu),
  };
}

export interface CatalogService {
  getCategoryTree(): Promise<CategoryTree>;
  listBrands(): Promise<readonly Brand[]>;
  listManufacturers(): Promise<readonly Manufacturer[]>;
}

export function createCatalogService(repository: CatalogRepository): CatalogService {
  return {
    getCategoryTree: async () => buildCategoryTree(await repository.listCategories()),
    listBrands: () => repository.listBrands(),
    listManufacturers: () => repository.listManufacturers(),
  };
}
