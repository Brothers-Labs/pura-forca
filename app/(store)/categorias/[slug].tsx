import { withPrerenderedQueries } from '@/core/prerender/with-prerendered-queries';
import { categoryLoader, listCategoryParams } from '@/features/catalog/screens/catalog-prerender';
import { CategoryScreen } from '@/features/catalog/screens/catalog-routes';

export const loader = categoryLoader;
export const generateStaticParams = listCategoryParams;
export default withPrerenderedQueries(CategoryScreen);
