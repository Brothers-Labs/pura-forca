import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { persistKeys, securePersistStorage } from '@/core/storage/persist-storage';
import type { Customer } from '@/features/customers/models/customer.schema';

import { authSessionSchema, type AuthSession } from '../models/auth.schema';

interface AuthState {
  readonly session: AuthSession | null;
  readonly hasHydrated: boolean;
  setSession(session: AuthSession): void;
  updateUser(user: Customer): void;
  clearSession(): void;
}

function isSessionUsable(session: AuthSession | null): session is AuthSession {
  return session !== null && new Date(session.expiresAt) > new Date();
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      session: null,
      hasHydrated: false,
      setSession: (session) => set({ session }),
      updateUser: (user) =>
        set((state) => (state.session ? { session: { ...state.session, user } } : state)),
      clearSession: () => set({ session: null }),
    }),
    {
      name: persistKeys.session,
      storage: securePersistStorage,
      partialize: (state) => ({ session: state.session }),
      merge: (persisted, current) => {
        const parsed = authSessionSchema.safeParse(
          (persisted as { session?: unknown } | undefined)?.session,
        );
        const session = parsed.success && isSessionUsable(parsed.data) ? parsed.data : null;
        return { ...current, session };
      },
      onRehydrateStorage: () => () => {
        useAuthStore.setState({ hasHydrated: true });
      },
    },
  ),
);

/** Resolves once the persisted session has been read, so writes are not overwritten by it. */
export function whenAuthStoreHydrated(): Promise<void> {
  if (useAuthStore.persist.hasHydrated()) return Promise.resolve();
  return new Promise((resolve) => {
    const unsubscribe = useAuthStore.persist.onFinishHydration(() => {
      unsubscribe();
      resolve();
    });
  });
}

/** Synchronous accessor used by infrastructure (mock "server" identity, HTTP auth header). */
export function getCurrentUser(): Customer | null {
  const session = useAuthStore.getState().session;
  return isSessionUsable(session) ? session.user : null;
}

export function getAccessToken(): string | null {
  const session = useAuthStore.getState().session;
  return isSessionUsable(session) ? session.accessToken : null;
}
