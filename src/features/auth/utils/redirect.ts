import { getAdminHomeRoute, type BackendCapabilities } from '@/core/config/backend-capabilities';
import type { UserRole } from '@/features/customers/models/customer.schema';

const ACCOUNT_HOME = '/minha-conta';

/** Only same-site relative paths are accepted as post-login destinations (no open redirect). */
export function sanitizeRedirect(value: unknown, fallback = ACCOUNT_HOME): string {
  if (typeof value !== 'string') return fallback;
  return /^\/(?!\/)[\w\-/]*$/.test(value) ? value : fallback;
}

/**
 * Where a user lands after signing in: the page that asked for the login, or else the home of
 * their role. Administrators sign in to manage the store, so theirs is the admin dashboard.
 */
export function resolvePostLoginPath(
  redirect: unknown,
  role: UserRole,
  capabilities: BackendCapabilities,
): string {
  const roleHome = role === 'admin' ? getAdminHomeRoute(capabilities) : ACCOUNT_HOME;
  return sanitizeRedirect(redirect, roleHome);
}
