import type { SideNavigationGroup } from '@/shared/components/side-navigation';

/** Keeps the entries whose page can be opened, dropping groups left without any. */
export function filterNavigationGroups(
  groups: readonly SideNavigationGroup[],
  isAvailable: (href: string) => boolean,
): readonly SideNavigationGroup[] {
  return groups
    .map((group) => ({ ...group, items: group.items.filter((item) => isAvailable(item.href)) }))
    .filter((group) => group.items.length > 0);
}
