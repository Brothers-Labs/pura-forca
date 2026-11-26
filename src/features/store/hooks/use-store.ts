import { useMutation, useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/core/api/query-keys';
import { useDependencies } from '@/core/providers/dependencies-context';
import type { PriceConditions } from '@/shared/components/price';

const SETTINGS_STALE_TIME_IN_MS = 5 * 60_000;

export function useStoreSettings() {
  const { store } = useDependencies();
  return useQuery({
    queryKey: queryKeys.storeSettings,
    queryFn: () => store.getSettings(),
    staleTime: SETTINGS_STALE_TIME_IN_MS,
  });
}

/** Commercial conditions every price display needs; null while settings load. */
export function usePriceConditions(): PriceConditions | null {
  const { data } = useStoreSettings();
  if (!data) return null;
  return {
    maxInstallments: data.installments.maxInstallments,
    minInstallmentInCents: data.installments.minInstallmentInCents,
    pixDiscountPercentage: data.pixDiscountPercentage,
  };
}

export function useNavigation() {
  const { store } = useDependencies();
  return useQuery({
    queryKey: queryKeys.navigation,
    queryFn: () => store.getNavigation(),
    staleTime: SETTINGS_STALE_TIME_IN_MS,
  });
}

export function useFaq() {
  const { store } = useDependencies();
  return useQuery({ queryKey: queryKeys.faq, queryFn: () => store.listFaq() });
}

export function useInstitutionalPage(slug: string) {
  const { store } = useDependencies();
  return useQuery({
    queryKey: queryKeys.institutionalPage(slug),
    queryFn: () => store.getInstitutionalPage(slug),
  });
}

export function useNewsletterSubscription() {
  const { store } = useDependencies();
  return useMutation({ mutationFn: (email: string) => store.subscribeNewsletter(email) });
}
