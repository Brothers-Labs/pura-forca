import { withPrerenderedQueries } from '@/core/prerender/with-prerendered-queries';
import { InstitutionalScreen } from '@/features/store/screens/content-screens';
import {
  institutionalPageLoader,
  listInstitutionalPageParams,
} from '@/features/store/screens/storefront-prerender';

export const loader = institutionalPageLoader;
export const generateStaticParams = listInstitutionalPageParams;
export default withPrerenderedQueries(InstitutionalScreen);
