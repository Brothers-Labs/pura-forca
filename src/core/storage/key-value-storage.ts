import AsyncStorage from '@react-native-async-storage/async-storage';

import type { KeyValueStorage } from './key-value-storage.types';

export const keyValueStorage: KeyValueStorage = {
  getItem: (key) => AsyncStorage.getItem(key),
  setItem: (key, value) => AsyncStorage.setItem(key, value),
  removeItem: (key) => AsyncStorage.removeItem(key),
};
