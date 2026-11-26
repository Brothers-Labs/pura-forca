import { AppError } from '@/core/errors/app-error';

export interface MockRuntime {
  /** Simulates network latency so loading states are exercised in mock mode. */
  delay(): Promise<void>;
}

export function createMockRuntime(latencyInMs: number): MockRuntime {
  return {
    delay: () =>
      latencyInMs > 0
        ? new Promise((resolve) => setTimeout(resolve, latencyInMs))
        : Promise.resolve(),
  };
}

/**
 * Deterministic triggers that let QA exercise failure paths without touching code.
 * Documented in docs/TESTING.md.
 */
export const mockScenarios = {
  networkFailureSearchTerm: 'erro-simulado',
  shippingUnavailablePostalCode: '00000000',
  declinedCardHolderName: 'RECUSADO',
  pendingCardHolderName: 'PENDENTE',
  cancelledCardHolderName: 'CANCELADO',
  failedCardHolderName: 'ERRO',
} as const;

export function throwSimulatedNetworkFailure(): never {
  throw new AppError('NETWORK_UNAVAILABLE', undefined, { details: { simulated: true } });
}

/** Mock-only digest. Real authentication must hash passwords on the server (Argon2/bcrypt). */
export function createMockPasswordDigest(password: string): string {
  const salted = `pura-forca-mock:${password}`;
  let hash = 0x811c9dc5;
  for (let index = 0; index < salted.length; index += 1) {
    hash ^= salted.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return `fnv1a:${hash.toString(16).padStart(8, '0')}`;
}
