import { Redirect, Slot, usePathname, type Href } from 'expo-router';

import { getAdminHomeRoute, isAdminRouteAvailable } from '@/core/config/backend-capabilities';
import { useDependencies } from '@/core/providers/dependencies-context';

/**
 * Layout of the admin area: pages the data source does not back yet are never mounted, so they
 * never request an API that does not exist. Opening one leads to the admin home instead.
 */
export function AdminRouteGate() {
  const { capabilities } = useDependencies();
  const pathname = usePathname();
  if (isAdminRouteAvailable(capabilities, pathname)) return <Slot />;
  return <Redirect href={getAdminHomeRoute(capabilities) as Href} />;
}
