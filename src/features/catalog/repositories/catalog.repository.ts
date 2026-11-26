import type { Brand, Category, Manufacturer } from '../models/catalog.schema';

export interface CatalogRepository {
  listCategories(): Promise<readonly Category[]>;
  listBrands(): Promise<readonly Brand[]>;
  listManufacturers(): Promise<readonly Manufacturer[]>;
}
