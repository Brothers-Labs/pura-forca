import { withPrerenderedQueries } from '@/core/prerender/with-prerendered-queries';
import { brandLoader, listBrandParams } from '@/features/catalog/screens/catalog-prerender';
import { BrandScreen } from '@/features/catalog/screens/catalog-routes';

export const loader = brandLoader;
export const generateStaticParams = listBrandParams;
export default withPrerenderedQueries(BrandScreen);
