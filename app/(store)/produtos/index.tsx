import { withPrerenderedQueries } from '@/core/prerender/with-prerendered-queries';
import { allProductsLoader } from '@/features/catalog/screens/catalog-prerender';
import { AllProductsScreen } from '@/features/catalog/screens/catalog-routes';

export const loader = allProductsLoader;
export default withPrerenderedQueries(AllProductsScreen);
