import * as SecureStore from 'expo-secure-store';

import type { KeyValueStorage } from './key-value-storage.types';

/** Native credentials live in the OS keychain/keystore. */
export const secureStorage: KeyValueStorage = {
  getItem: (key) => SecureStore.getItemAsync(key),
  setItem: (key, value) => SecureStore.setItemAsync(key, value),
  removeItem: (key) => SecureStore.deleteItemAsync(key),
};
