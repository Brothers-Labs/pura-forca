/**
 * Collision-resistant identifiers for client-generated records (mock persistence and
 * idempotency keys). Uses Web Crypto when present; never used for security secrets.
 */
export function generateId(prefix: string): string {
  const randomPart =
    typeof globalThis.crypto?.randomUUID === 'function'
      ? globalThis.crypto.randomUUID().replace(/-/g, '').slice(0, 16)
      : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
  return `${prefix}_${randomPart}`;
}
