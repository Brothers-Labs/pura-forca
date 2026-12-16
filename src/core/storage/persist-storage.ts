import { createJSONStorage } from 'zustand/middleware';

import { keyValueStorage } from './key-value-storage';
import type { KeyValueStorage } from './key-value-storage.types';
import { secureStorage } from './secure-storage';

function toPersistStorage(storage: KeyValueStorage) {
  return createJSONStorage(() => storage);
}

/** Non-sensitive UI state (cart, favorites, referral, menu groups). */
export const localPersistStorage = toPersistStorage(keyValueStorage);

/** Session state: keychain on native, tab-scoped on web (see secure-storage.web.ts). */
export const securePersistStorage = toPersistStorage(secureStorage);

export const persistKeys = {
  cart: 'pura-forca:cart:v1',
  favorites: 'pura-forca:favorites:v1',
  session: 'pura-forca:session:v1',
  referral: 'pura-forca:referral:v1',
  navigation: 'pura-forca:navigation:v1',
} as const;
