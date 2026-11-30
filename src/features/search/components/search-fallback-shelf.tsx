import { ProductShelf } from '@/features/products/components/product-shelf';
import type { ProductQuery } from '@/features/products/models/product.schema';
import { useProductList } from '@/features/products/hooks/use-products';

const bestSellersQuery: ProductQuery = {
  sort: 'best_sellers',
  availability: 'in_stock',
  pageSize: 10,
};

/** Keeps a search without results from being a dead end: offers what sells the most. */
export function SearchFallbackShelf() {
  const { data } = useProductList(bestSellersQuery);
  const products = data?.data ?? [];
  if (products.length === 0) return null;
  return (
    <ProductShelf
      title="Os mais vendidos"
      products={products}
      viewAllHref={{ pathname: '/produtos', params: { ordem: 'best_sellers' } }}
    />
  );
}
