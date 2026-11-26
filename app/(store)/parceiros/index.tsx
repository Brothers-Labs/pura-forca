import { withPrerenderedQueries } from '@/core/prerender/with-prerendered-queries';
import { PartnerProgramScreen } from '@/features/partners/screens/partner-screens';
import { storefrontShellLoader } from '@/features/store/screens/storefront-prerender';

export const loader = storefrontShellLoader;
export default withPrerenderedQueries(PartnerProgramScreen);
