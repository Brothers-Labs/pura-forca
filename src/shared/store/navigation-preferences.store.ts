import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { localPersistStorage, persistKeys } from '@/core/storage/persist-storage';

interface NavigationPreferencesState {
  /** Groups the user opened or closed, by menu and group title; absent groups follow the page. */
  readonly expandedGroups: Readonly<Record<string, boolean>>;
  setGroupExpanded(menu: string, group: string, isExpanded: boolean): void;
}

export function navigationGroupKey(menu: string, group: string): string {
  return `${menu}/${group}`;
}

/** Remembers the collapsible menu groups between sessions; non-sensitive UI state only. */
export const useNavigationPreferencesStore = create<NavigationPreferencesState>()(
  persist(
    (set) => ({
      expandedGroups: {},
      setGroupExpanded: (menu, group, isExpanded) =>
        set((state) => ({
          expandedGroups: {
            ...state.expandedGroups,
            [navigationGroupKey(menu, group)]: isExpanded,
          },
        })),
    }),
    {
      name: persistKeys.navigation,
      storage: localPersistStorage,
      partialize: ({ expandedGroups }) => ({ expandedGroups }),
    },
  ),
);
