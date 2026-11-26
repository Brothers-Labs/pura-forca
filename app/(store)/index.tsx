import { withPrerenderedQueries } from '@/core/prerender/with-prerendered-queries';
import { homeLoader } from '@/features/home/screens/home-prerender';
import { HomeScreen } from '@/features/home/screens/home-screen';

export const loader = homeLoader;
export default withPrerenderedQueries(HomeScreen);
