import type { KeyValueStorage } from './key-value-storage.types';

/**
 * Browsers offer no secure storage reachable from JavaScript. In API mode the backend
 * must issue HttpOnly, Secure, SameSite cookies and this adapter keeps nothing durable.
 * In mock mode the demo session lives in sessionStorage so it ends with the tab.
 */
function getSessionStorage(): Storage | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

export const secureStorage: KeyValueStorage = {
  async getItem(key) {
    return getSessionStorage()?.getItem(key) ?? null;
  },
  async setItem(key, value) {
    getSessionStorage()?.setItem(key, value);
  },
  async removeItem(key) {
    getSessionStorage()?.removeItem(key);
  },
};
