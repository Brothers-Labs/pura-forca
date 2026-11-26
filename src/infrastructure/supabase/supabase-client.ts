import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { Platform } from 'react-native';

import type { AppEnvironment } from '@/core/config/env';
import { keyValueStorage } from '@/core/storage/key-value-storage';
import type { Database } from '@/shared/types/database.types';

export type PuraForcaSupabaseClient = SupabaseClient<Database>;

/**
 * Typed client with the publishable key only. Row Level Security is the authorization
 * boundary; privileged operations run in Edge Functions with server-side secrets.
 */
export function createSupabaseClient(env: AppEnvironment): PuraForcaSupabaseClient {
  return createClient<Database>(env.supabaseUrl, env.supabasePublishableKey, {
    auth: {
      storage: keyValueStorage,
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: Platform.OS === 'web',
    },
  });
}

/**
 * Sessionless client for build-time reads of the public storefront. Token refresh timers would
 * keep the static export process alive, and no visitor session exists there.
 */
export function createAnonymousSupabaseClient(env: AppEnvironment): PuraForcaSupabaseClient {
  return createClient<Database>(env.supabaseUrl, env.supabasePublishableKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
