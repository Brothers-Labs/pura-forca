import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { queryKeys } from '@/core/api/query-keys';
import { useDependencies } from '@/core/providers/dependencies-context';
import { useAuthStore } from '@/features/auth/store/auth.store';
import { useSession } from '@/features/auth/hooks/use-auth';

export function useProfile() {
  const { customers } = useDependencies();
  const { isAuthenticated } = useSession();
  return useQuery({
    queryKey: queryKeys.account.profile,
    queryFn: () => customers.getMe(),
    enabled: isAuthenticated,
  });
}

export function useUpdateProfile() {
  const { customers } = useDependencies();
  const queryClient = useQueryClient();
  const updateUser = useAuthStore((state) => state.updateUser);
  return useMutation({
    mutationFn: (input: unknown) => customers.updateMe(input),
    onSuccess: (customer) => {
      queryClient.setQueryData(queryKeys.account.profile, customer);
      updateUser(customer);
    },
  });
}

export function useAddresses() {
  const { customers } = useDependencies();
  const { isAuthenticated } = useSession();
  return useQuery({
    queryKey: queryKeys.account.addresses,
    queryFn: () => customers.listAddresses(),
    enabled: isAuthenticated,
  });
}

export function useSaveAddress() {
  const { customers } = useDependencies();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ addressId, input }: { addressId: string | null; input: unknown }) =>
      customers.saveAddress(addressId, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.account.addresses }),
  });
}

export function useDeleteAddress() {
  const { customers } = useDependencies();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (addressId: string) => customers.deleteAddress(addressId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.account.addresses }),
  });
}
