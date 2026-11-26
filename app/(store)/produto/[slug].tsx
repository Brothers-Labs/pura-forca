import { withPrerenderedQueries } from '@/core/prerender/with-prerendered-queries';
import {
  listProductParams,
  productDetailLoader,
} from '@/features/products/screens/product-detail-prerender';
import { ProductDetailScreen } from '@/features/products/screens/product-detail-screen';

export const loader = productDetailLoader;
export const generateStaticParams = listProductParams;
export default withPrerenderedQueries(ProductDetailScreen);
