import type { ReactElement } from 'react';

import { buildProduct } from '../../../../tests/factories/domain.factories';
import {
  getAllByTestIdInDom,
  getByTextInDom,
  isHiddenInDom,
  renderInDom,
  type DomRenderResult,
} from '../../../../tests/helpers/dom-render';

import type { Product } from '../models/product.schema';
import { ProductGrid } from './product-grid';
import { ProductShelf } from './product-shelf';

// The real card needs the cart, store and favorites providers; only the layout is under test.
// The web preset serves react-native from react-native-web, which requireActual bypasses.
jest.mock('./product-card', () => {
  const { Text, View } = jest.requireActual<typeof import('react-native')>('react-native-web');
  return {
    ProductCard: ({ product }: { product: Product }): ReactElement => <Text>{product.name}</Text>,
    ProductCardSkeleton: (): ReactElement => <View testID="product-card-skeleton" />,
  };
});
// The icon package and expo-router ship ESM that Jest does not load; neither is under test here.
jest.mock('lucide-react-native', () => ({ ChevronLeft: () => null, ChevronRight: () => null }));
jest.mock('@/shared/components/navigation-elements', () => ({ SectionHeader: () => null }));

const products = [
  buildProduct({ id: 'product-1', slug: 'whey', name: 'Whey Protein' }),
  buildProduct({ id: 'product-2', slug: 'creatina', name: 'Creatina' }),
];

// jsdom never measures layout: this is the state the prerendered HTML ships with.
describe('product lists before their width is measured', () => {
  let rendered: DomRenderResult | null = null;

  afterEach(() => {
    rendered?.unmount();
    rendered = null;
  });

  it('ProductShelf shows skeletons and keeps the products in the markup for crawlers', async () => {
    rendered = await renderInDom(<ProductShelf title="Lançamentos" products={products} />);
    const skeletons = getAllByTestIdInDom(rendered.container, 'product-card-skeleton');

    expect(skeletons.length).toBeGreaterThan(0);
    expect(skeletons.every((skeleton) => !isHiddenInDom(skeleton))).toBe(true);
    expect(isHiddenInDom(getByTextInDom(rendered.container, 'Whey Protein'))).toBe(true);
    expect(isHiddenInDom(getByTextInDom(rendered.container, 'Creatina'))).toBe(true);
  });

  it('ProductGrid shows one skeleton per product and keeps the products in the markup', async () => {
    rendered = await renderInDom(<ProductGrid products={products} />);

    expect(getAllByTestIdInDom(rendered.container, 'product-card-skeleton')).toHaveLength(
      products.length,
    );
    expect(isHiddenInDom(getByTextInDom(rendered.container, 'Whey Protein'))).toBe(true);
  });

  it('ProductGrid renders only skeletons while loading', async () => {
    rendered = await renderInDom(<ProductGrid products={[]} isLoading skeletonCount={3} />);

    expect(getAllByTestIdInDom(rendered.container, 'product-card-skeleton')).toHaveLength(3);
  });
});
