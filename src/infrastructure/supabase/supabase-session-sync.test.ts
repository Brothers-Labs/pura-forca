import type { AuthChangeEvent, Session } from '@supabase/supabase-js';

import type { AuthSession } from '@/features/auth/models/auth.schema';

import type { PuraForcaSupabaseClient } from './supabase-client';
import { synchronizeSupabaseSession, type SynchronizedSessionStore } from './supabase-session-sync';

type Listener = (event: AuthChangeEvent, session: Session | null) => void;

function supabaseSession(userId: string, accessToken: string): Session {
  return {
    access_token: accessToken,
    refresh_token: 'refresh',
    expires_in: 3600,
    expires_at: 1_790_000_000,
    token_type: 'bearer',
    user: {
      id: userId,
      aud: 'authenticated',
      app_metadata: {},
      user_metadata: {},
      created_at: '2026-11-26T12:00:00+00:00',
    },
  };
}

function appSession(userId: string, accessToken: string): AuthSession {
  return {
    user: {
      id: userId,
      name: 'Maria Souza',
      email: 'maria@example.com',
      phone: null,
      cpf: null,
      role: 'customer',
      partnerId: null,
      communicationPreferences: { email: false, whatsapp: false },
      createdAt: '2026-11-26T12:00:00+00:00',
    },
    accessToken,
    expiresAt: '2026-11-26T13:00:00.000Z',
  };
}

function setup(initial: AuthSession | null, currentClientSession: Session | null) {
  let listener: Listener = () => undefined;
  const unsubscribe = jest.fn();
  const client = {
    auth: {
      onAuthStateChange: (callback: Listener) => {
        listener = callback;
        return { data: { subscription: { unsubscribe } } };
      },
      getSession: async () => ({ data: { session: currentClientSession }, error: null }),
    },
  } as unknown as PuraForcaSupabaseClient;

  let stored = initial;
  const store: SynchronizedSessionStore = {
    whenHydrated: async () => undefined,
    getSession: () => stored,
    setSession: (session) => {
      stored = session;
    },
    clearSession: () => {
      stored = null;
    },
  };
  const createSession = jest.fn(async (session: Session) =>
    appSession(session.user.id, session.access_token),
  );
  const stop = synchronizeSupabaseSession(client, { createSession }, store);

  const emit = async (event: AuthChangeEvent, session: Session | null) => {
    listener(event, session);
    // Flush the deferred handler and its awaited promises.
    await new Promise((resolve) => setTimeout(resolve, 0));
    await new Promise((resolve) => setTimeout(resolve, 0));
  };

  return { emit, stored: () => stored, createSession, stop, unsubscribe };
}

describe('synchronizeSupabaseSession', () => {
  it('updates tokens after a refresh without reloading the profile', async () => {
    const sync = setup(appSession('user-1', 'old'), null);

    await sync.emit('TOKEN_REFRESHED', supabaseSession('user-1', 'new'));

    expect(sync.stored()?.accessToken).toBe('new');
    expect(sync.stored()?.expiresAt).toBe(new Date(1_790_000_000 * 1000).toISOString());
    expect(sync.createSession).not.toHaveBeenCalled();
  });

  it('restores the app session from a persisted Supabase session', async () => {
    const session = supabaseSession('user-1', 'token');
    const sync = setup(null, session);

    await sync.emit('INITIAL_SESSION', session);

    expect(sync.createSession).toHaveBeenCalledTimes(1);
    expect(sync.stored()?.user.id).toBe('user-1');
  });

  it('discards a restored session when the client session changed meanwhile', async () => {
    const sync = setup(null, null);

    await sync.emit('SIGNED_IN', supabaseSession('user-1', 'token'));

    expect(sync.stored()).toBeNull();
  });

  it('clears the app session on sign out and on an empty initial session', async () => {
    const signedOut = setup(appSession('user-1', 'token'), null);
    await signedOut.emit('SIGNED_OUT', null);
    expect(signedOut.stored()).toBeNull();

    const stale = setup(appSession('user-1', 'token'), null);
    await stale.emit('INITIAL_SESSION', null);
    expect(stale.stored()).toBeNull();
  });

  it('ignores password recovery sessions', async () => {
    const recovery = supabaseSession('user-1', 'token');
    const sync = setup(null, recovery);

    await sync.emit('PASSWORD_RECOVERY', recovery);

    expect(sync.stored()).toBeNull();
    expect(sync.createSession).not.toHaveBeenCalled();
  });

  it('unsubscribes when stopped', () => {
    const sync = setup(null, null);

    sync.stop();

    expect(sync.unsubscribe).toHaveBeenCalledTimes(1);
  });
});
