import { withPrerenderedQueries } from '@/core/prerender/with-prerendered-queries';
import { offersLoader } from '@/features/catalog/screens/catalog-prerender';
import { OffersScreen } from '@/features/catalog/screens/catalog-routes';

export const loader = offersLoader;
export default withPrerenderedQueries(OffersScreen);
