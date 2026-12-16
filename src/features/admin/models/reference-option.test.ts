import type { Category } from '@/features/catalog/models/catalog.schema';

import { toReferenceOptions } from './reference-option';

function buildCategory(overrides: Partial<Category>): Category {
  return {
    id: 'cat_test',
    name: 'Categoria',
    slug: 'categoria',
    parentId: null,
    description: null,
    position: 1,
    showInMenu: true,
    active: true,
    seo: { title: 'Categoria', description: 'Categoria de teste' },
    ...overrides,
  };
}

describe('toReferenceOptions', () => {
  it('describes records by name, sorted alphabetically, keeping the parent category', () => {
    const options = toReferenceOptions([
      buildCategory({ id: 'cat_whey', name: 'Whey Protein' }),
      buildCategory({ id: 'cat_isolado', name: 'Isolado', parentId: 'cat_whey' }),
      buildCategory({ id: 'cat_creatina', name: 'Creatina' }),
    ]);

    expect(options).toEqual([
      { value: 'cat_creatina', label: 'Creatina', description: null, parentId: null },
      { value: 'cat_isolado', label: 'Isolado', description: null, parentId: 'cat_whey' },
      { value: 'cat_whey', label: 'Whey Protein', description: null, parentId: null },
    ]);
  });

  it('returns no options for an empty resource', () => {
    expect(toReferenceOptions([])).toEqual([]);
  });
});
