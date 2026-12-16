import { useMemo } from 'react';

import { isRouteAvailable } from '@/core/config/backend-capabilities';
import { useDependencies } from '@/core/providers/dependencies-context';
import { isWhatsAppOrderOpen } from '@/features/checkout/utils/whatsapp-order-lifecycle';
import type { SideNavigationBadge, SideNavigationGroup } from '@/shared/components/side-navigation';
import { filterNavigationGroups } from '@/shared/utils/navigation-groups';

import { adminNavigationGroups } from '../config/admin-navigation';
import { useAdminWhatsAppOrders } from './use-admin';

const WHATSAPP_ORDERS_HREF = '/admin/pedidos-whatsapp';

function withBadge(
  groups: readonly SideNavigationGroup[],
  href: string,
  badge: SideNavigationBadge,
): readonly SideNavigationGroup[] {
  return groups.map((group) =>
    group.items.some((item) => item.href === href)
      ? {
          ...group,
          items: group.items.map((item) => (item.href === href ? { ...item, badge } : item)),
        }
      : group,
  );
}

/**
 * The admin menu with live counts: open WhatsApp orders (awaiting contact or in negotiation,
 * the "Em aberto" filter of their list) are leads that go cold, so the menu keeps them in sight.
 * The orders are only fetched for administrators. Pages the data source does not back yet are
 * left out.
 */
export function useAdminNavigationGroups(): readonly SideNavigationGroup[] {
  const { capabilities } = useDependencies();
  const whatsAppOrders = useAdminWhatsAppOrders();
  const openCount = useMemo(
    () => (whatsAppOrders.data ?? []).filter((order) => isWhatsAppOrderOpen(order.status)).length,
    [whatsAppOrders.data],
  );
  const availableGroups = useMemo(
    () =>
      filterNavigationGroups(adminNavigationGroups, (href) => isRouteAvailable(capabilities, href)),
    [capabilities],
  );
  return useMemo(
    () =>
      openCount > 0
        ? withBadge(availableGroups, WHATSAPP_ORDERS_HREF, {
            count: openCount,
            description: 'em aberto',
          })
        : availableGroups,
    [availableGroups, openCount],
  );
}
