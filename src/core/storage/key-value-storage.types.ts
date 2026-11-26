/**
 * Platform-agnostic persistence for NON-sensitive data (cart, favorites, mock database).
 * Credentials must go through `secureStorage` instead.
 */
export interface KeyValueStorage {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
}
