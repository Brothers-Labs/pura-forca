import { createStorefrontLoader } from '@/features/store/screens/storefront-prerender';

import { homeQueries } from '../hooks/use-home-content';

export const homeLoader = createStorefrontLoader(({ queryClient, services }) =>
  queryClient.fetchQuery(homeQueries.content(services.home)),
);
