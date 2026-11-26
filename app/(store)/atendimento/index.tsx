import { withPrerenderedQueries } from '@/core/prerender/with-prerendered-queries';
import { SupportScreen } from '@/features/store/screens/content-screens';
import { supportPageLoader } from '@/features/store/screens/storefront-prerender';

export const loader = supportPageLoader;
export default withPrerenderedQueries(SupportScreen);
