import type { SideNavigationGroup } from '@/shared/components/side-navigation';

import { filterNavigationGroups } from './navigation-groups';

const icon = () => null;

const groups: readonly SideNavigationGroup[] = [
  { items: [{ href: '/admin', label: 'Dashboard', icon }] },
  {
    title: 'Vendas',
    items: [
      { href: '/admin/pedidos', label: 'Pedidos', icon },
      { href: '/admin/pedidos-whatsapp', label: 'Pedidos WhatsApp', icon },
    ],
  },
];

describe('filterNavigationGroups', () => {
  it('keeps only the entries that can be opened', () => {
    const filtered = filterNavigationGroups(groups, (href) => href === '/admin/pedidos-whatsapp');
    expect(filtered).toEqual([
      {
        title: 'Vendas',
        items: [{ href: '/admin/pedidos-whatsapp', label: 'Pedidos WhatsApp', icon }],
      },
    ]);
  });

  it('keeps every group when everything is available', () => {
    expect(filterNavigationGroups(groups, () => true)).toEqual(groups);
  });
});
