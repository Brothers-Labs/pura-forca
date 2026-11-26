import type { AuthChangeEvent, Session } from '@supabase/supabase-js';

import type { AuthSession } from '@/features/auth/models/auth.schema';

import { toAuthSession } from './mappers/account.mapper';
import type { PuraForcaSupabaseClient } from './supabase-client';

export interface SynchronizedSessionStore {
  whenHydrated(): Promise<void>;
  getSession(): AuthSession | null;
  setSession(session: AuthSession): void;
  clearSession(): void;
}

export interface SessionFactory {
  createSession(session: Session, user: Session['user']): Promise<AuthSession>;
}

/**
 * Keeps the persisted app session aligned with the Supabase client, which refreshes tokens on
 * its own. Without it the stored access token would expire after one hour and the customer
 * would look signed out while Supabase still holds a valid refresh token.
 *
 * Returns the unsubscribe function.
 */
export function synchronizeSupabaseSession(
  client: PuraForcaSupabaseClient,
  sessions: SessionFactory,
  store: SynchronizedSessionStore,
): () => void {
  const handle = async (event: AuthChangeEvent, session: Session | null) => {
    // Rehydration of the persisted store would otherwise overwrite what is set here.
    await store.whenHydrated();
    if (event === 'SIGNED_OUT' || (event === 'INITIAL_SESSION' && !session)) {
      store.clearSession();
      return;
    }
    // A recovery session exists only to set a new password; the customer signs in afterwards.
    if (!session || event === 'PASSWORD_RECOVERY') return;

    const current = store.getSession();
    if (current?.user.id === session.user.id) {
      store.setSession(toAuthSession(session, current.user));
      return;
    }
    // The profile is loaded asynchronously; ignore the event if the session changed meanwhile.
    const restored = await sessions.createSession(session, session.user);
    const { data } = await client.auth.getSession();
    if (data.session?.user.id === restored.user.id) store.setSession(restored);
  };

  const { data } = client.auth.onAuthStateChange((event, session) => {
    // Supabase calls inside this callback would deadlock on the auth lock, so work is deferred.
    setTimeout(() => {
      handle(event, session).catch((error: unknown) => {
        console.warn('Could not synchronize the Supabase session.', error);
      });
    }, 0);
  });
  return () => data.subscription.unsubscribe();
}
