import type { KeyValueStorage } from './key-value-storage.types';

/** Static rendering runs in Node, where `window` does not exist. */
function getBrowserStorage(): Storage | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export const keyValueStorage: KeyValueStorage = {
  async getItem(key) {
    return getBrowserStorage()?.getItem(key) ?? null;
  },
  async setItem(key, value) {
    getBrowserStorage()?.setItem(key, value);
  },
  async removeItem(key) {
    getBrowserStorage()?.removeItem(key);
  },
};
