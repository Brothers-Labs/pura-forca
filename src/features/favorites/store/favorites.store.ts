import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { localPersistStorage, persistKeys } from '@/core/storage/persist-storage';
import { nowIso } from '@/shared/utils/date';

export interface Favorite {
  readonly productId: string;
  readonly addedAt: string;
}

interface FavoritesState {
  readonly favorites: readonly Favorite[];
  toggle(productId: string): boolean;
  remove(productId: string): void;
}

/**
 * Local-first favorites so guests can use them. Syncing with
 * GET /customers/me/favorites after login is listed in docs/ROADMAP.md.
 */
export const useFavoritesStore = create<FavoritesState>()(
  persist(
    (set, get) => ({
      favorites: [],
      toggle: (productId) => {
        const isFavorite = get().favorites.some((favorite) => favorite.productId === productId);
        set((state) => ({
          favorites: isFavorite
            ? state.favorites.filter((favorite) => favorite.productId !== productId)
            : [...state.favorites, { productId, addedAt: nowIso() }],
        }));
        return !isFavorite;
      },
      remove: (productId) =>
        set((state) => ({
          favorites: state.favorites.filter((favorite) => favorite.productId !== productId),
        })),
    }),
    { name: persistKeys.favorites, storage: localPersistStorage },
  ),
);

export function useIsFavorite(productId: string): boolean {
  return useFavoritesStore((state) =>
    state.favorites.some((favorite) => favorite.productId === productId),
  );
}
