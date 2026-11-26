import type { Brand, Category, Manufacturer } from '../models/catalog.schema';
import type { CatalogRepository } from '../repositories/catalog.repository';

export interface CategoryTree {
  readonly all: readonly Category[];
  readonly roots: readonly Category[];
  readonly menu: readonly Category[];
  readonly childrenByParentId: ReadonlyMap<string, readonly Category[]>;
}

export function buildCategoryTree(categories: readonly Category[]): CategoryTree {
  const sorted = [...categories].sort((a, b) => a.position - b.position);
  const childrenByParentId = new Map<string, Category[]>();
  for (const category of sorted) {
    if (!category.parentId) continue;
    const siblings = childrenByParentId.get(category.parentId) ?? [];
    siblings.push(category);
    childrenByParentId.set(category.parentId, siblings);
  }
  const roots = sorted.filter((category) => category.parentId === null);
  return {
    all: sorted,
    roots,
    menu: roots.filter((category) => category.showInMenu),
    childrenByParentId,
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
