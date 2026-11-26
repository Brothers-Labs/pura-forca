import type { KeyValueStorage } from './key-value-storage.types';

/** Volatile storage for build-time rendering and tests, where nothing must outlive the process. */
export function createMemoryStorage(): KeyValueStorage {
  const entries = new Map<string, string>();
  return {
    getItem: async (key) => entries.get(key) ?? null,
    setItem: async (key, value) => {
      entries.set(key, value);
    },
    removeItem: async (key) => {
      entries.delete(key);
    },
  };
}
