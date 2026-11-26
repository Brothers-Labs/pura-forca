import { useMutation, useQueryClient } from '@tanstack/react-query';

import { queryKeys } from '@/core/api/query-keys';
import { useDependencies } from '@/core/providers/dependencies-context';
import { useCartStore } from '@/features/cart/store/cart.store';
import type { UserRole } from '@/features/customers/models/customer.schema';

import { useAuthStore } from '../store/auth.store';

export function useSession() {
  const session = useAuthStore((state) => state.session);
  const hasHydrated = useAuthStore((state) => state.hasHydrated);
  const user = session && new Date(session.expiresAt) > new Date() ? session.user : null;
  return {
    user,
    isAuthenticated: user !== null,
    hasHydrated,
    hasRole: (role: UserRole) => user?.role === role,
  };
}

function clearPrivateQueries(queryClient: ReturnType<typeof useQueryClient>) {
  queryClient.removeQueries({ queryKey: queryKeys.account.all });
  queryClient.removeQueries({ queryKey: queryKeys.partner.all });
  queryClient.removeQueries({ queryKey: queryKeys.admin.all });
}

export function useLogin() {
  const { auth } = useDependencies();
  const queryClient = useQueryClient();
  const assignOwner = useCartStore((state) => state.assignOwner);
  return useMutation({
    mutationFn: auth.login,
    onSuccess: (session) => {
      clearPrivateQueries(queryClient);
      // Associates the guest cart; POST /cart/merge performs the server-side merge in API mode.
      assignOwner(session.user.id);
    },
  });
}

export function useRegister() {
  const { auth } = useDependencies();
  const assignOwner = useCartStore((state) => state.assignOwner);
  return useMutation({
    mutationFn: auth.register,
    onSuccess: (session) => assignOwner(session.user.id),
  });
}

export function useLogout() {
  const { auth } = useDependencies();
  const queryClient = useQueryClient();
  const assignOwner = useCartStore((state) => state.assignOwner);
  return useMutation({
    mutationFn: () => auth.logout(),
    onSettled: () => {
      clearPrivateQueries(queryClient);
      assignOwner(null);
    },
  });
}

export function usePasswordResetRequest() {
  const { auth } = useDependencies();
  return useMutation({ mutationFn: auth.requestPasswordReset });
}

export function usePasswordReset() {
  const { auth } = useDependencies();
  return useMutation({ mutationFn: auth.resetPassword });
}

export function useChangePassword() {
  const { auth } = useDependencies();
  return useMutation({ mutationFn: auth.changePassword });
}
