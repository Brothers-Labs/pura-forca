import type { Category } from '../models/catalog.schema';
import { buildCategoryTree } from '../services/catalog.service';
import { resolveCategoryPage, toBrandScope, toInitialProductQuery } from './catalog-scope';

function category(overrides: Partial<Category> & Pick<Category, 'id' | 'slug'>): Category {
  return {
    name: overrides.slug,
    description: null,
    parentId: null,
    position: 0,
    showInMenu: true,
    active: true,
    seo: { title: overrides.slug, description: overrides.slug },
    ...overrides,
  };
}

const tree = buildCategoryTree([
  category({ id: 'c1', slug: 'proteinas' }),
  category({ id: 'c2', slug: 'whey', parentId: 'c1' }),
]);

describe('catalog scope', () => {
  it('scopes a root category by its own slug', () => {
    expect(resolveCategoryPage(tree, 'proteinas')).toMatchObject({
      parent: null,
      scope: { categorySlug: 'proteinas' },
    });
  });

  it('scopes a subcategory inside its parent', () => {
    expect(resolveCategoryPage(tree, 'whey')).toMatchObject({
      parent: { slug: 'proteinas' },
      scope: { categorySlug: 'proteinas', subcategorySlug: 'whey' },
    });
  });

  it('returns null for an unknown slug', () => {
    expect(resolveCategoryPage(tree, 'inexistente')).toBeNull();
  });

  it('keeps the subcategory of the scope in the initial listing query', () => {
    expect(
      toInitialProductQuery({ categorySlug: 'proteinas', subcategorySlug: 'whey' }),
    ).toMatchObject({ categorySlug: 'proteinas', subcategorySlug: 'whey', page: 1 });
  });

  it('scopes a brand page by the brand slug', () => {
    expect(toInitialProductQuery(toBrandScope({ slug: 'growth' }))).toMatchObject({
      brandSlugs: ['growth'],
    });
  });
});
