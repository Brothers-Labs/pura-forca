import { AppError } from '@/core/errors/app-error';
import type { Customer, UserRole } from '@/features/customers/models/customer.schema';

/**
 * Lets mock repositories emulate the backend's "who is calling" resolution, which in API
 * mode comes from the access token or session cookie.
 */
export type CurrentUserReader = () => Customer | null;

export function requireCurrentUser(
  readCurrentUser: CurrentUserReader,
  allowedRoles?: readonly UserRole[],
): Customer {
  const user = readCurrentUser();
  if (!user) throw new AppError('UNAUTHORIZED');
  if (allowedRoles && !allowedRoles.includes(user.role)) throw new AppError('FORBIDDEN');
  return user;
}
