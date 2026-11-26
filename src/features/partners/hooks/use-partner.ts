import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { queryKeys } from '@/core/api/query-keys';
import { useDependencies } from '@/core/providers/dependencies-context';
import { useSession } from '@/features/auth/hooks/use-auth';

function useIsPartner() {
  const { hasRole } = useSession();
  return hasRole('partner');
}

export function usePartnerProfile() {
  const { partners } = useDependencies();
  return useQuery({
    queryKey: queryKeys.partner.profile,
    queryFn: () => partners.getMe(),
    enabled: useIsPartner(),
  });
}

export function usePartnerDashboard() {
  const { partners } = useDependencies();
  return useQuery({
    queryKey: queryKeys.partner.dashboard,
    queryFn: () => partners.getDashboard(),
    enabled: useIsPartner(),
  });
}

export function usePartnerCoupons() {
  const { partners } = useDependencies();
  return useQuery({
    queryKey: queryKeys.partner.coupons,
    queryFn: () => partners.listCoupons(),
    enabled: useIsPartner(),
  });
}

export function usePartnerCommissions() {
  const { partners } = useDependencies();
  return useQuery({
    queryKey: queryKeys.partner.commissions,
    queryFn: () => partners.listCommissions(),
    enabled: useIsPartner(),
  });
}

export function usePartnerTransactions() {
  const { partners } = useDependencies();
  return useQuery({
    queryKey: queryKeys.partner.transactions,
    queryFn: () => partners.listTransactions(),
    enabled: useIsPartner(),
  });
}

export function usePartnerBenefitRequests() {
  const { partners } = useDependencies();
  return useQuery({
    queryKey: queryKeys.partner.benefitRequests,
    queryFn: () => partners.listBenefitRequests(),
    enabled: useIsPartner(),
  });
}

function usePartnerMutation<TInput, TResult>(mutationFn: (input: TInput) => Promise<TResult>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.partner.all }),
  });
}

export function useRequestWithdrawal() {
  const { partners } = useDependencies();
  return usePartnerMutation((input: unknown) => partners.requestWithdrawal(input));
}

export function useRequestCreditConversion() {
  const { partners } = useDependencies();
  return usePartnerMutation((input: unknown) => partners.requestStoreCreditConversion(input));
}

export function useRequestBenefitChange() {
  const { partners } = useDependencies();
  return usePartnerMutation((input: unknown) => partners.requestBenefitChange(input));
}

export function usePartnerApplication() {
  const { partners } = useDependencies();
  return useMutation({ mutationFn: (input: unknown) => partners.submitApplication(input) });
}
