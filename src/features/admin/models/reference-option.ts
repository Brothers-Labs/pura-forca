import type { AdminEntityMap } from '../repositories/admin.repository';

/** Admin resources that other records point to by id. */
export type ReferenceResource = Extract<
  keyof AdminEntityMap,
  'categories' | 'brands' | 'manufacturers' | 'products' | 'partners'
>;

/** A record another entity points to by id, described the way the admin recognizes it. */
export interface ReferenceOption {
  readonly value: string;
  readonly label: string;
  /** Secondary text, such as a product SKU. */
  readonly description: string | null;
  /** Parent category, so subcategories can be narrowed to the chosen category. */
  readonly parentId: string | null;
}

type ReferenceRecord = AdminEntityMap[ReferenceResource];

function toReferenceOption(record: ReferenceRecord): ReferenceOption {
  return {
    value: record.id,
    label: record.name,
    description: 'sku' in record ? record.sku : null,
    parentId: 'parentId' in record ? record.parentId : null,
  };
}

/** Options sorted by name, the order an admin scans a list in. */
export function toReferenceOptions(records: readonly ReferenceRecord[]): readonly ReferenceOption[] {
  return records
    .map(toReferenceOption)
    .sort((first, second) => first.label.localeCompare(second.label, 'pt-BR'));
}
