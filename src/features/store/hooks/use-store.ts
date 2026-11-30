import { queryOptions, useMutation, useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/core/api/query-keys';
import { useDependencies } from '@/core/providers/dependencies-context';
import type { PriceConditions } from '@/shared/components/price';

import type { StoreService } from '../services/store.service';

const SETTINGS_STALE_TIME_IN_MS = 5 * 60_000;

/** Shared by the hooks and the build-time prefetch so both address the same cache entries. */
export const storeQueries = {
  settings: (store: StoreService) =>
    queryOptions({
      queryKey: queryKeys.storeSettings,
      queryFn: () => store.getSettings(),
      staleTime: SETTINGS_STALE_TIME_IN_MS,
    }),
  navigation: (store: StoreService) =>
    queryOptions({
      queryKey: queryKeys.navigation,
      queryFn: () => store.getNavigation(),
      staleTime: SETTINGS_STALE_TIME_IN_MS,
    }),
  faq: (store: StoreService) =>
    queryOptions({ queryKey: queryKeys.faq, queryFn: () => store.listFaq() }),
  institutionalPage: (store: StoreService, slug: string) =>
    queryOptions({
      queryKey: queryKeys.institutionalPage(slug),
      queryFn: () => store.getInstitutionalPage(slug),
    }),
  whatsAppChannels: (store: StoreService) =>
    queryOptions({
      queryKey: queryKeys.whatsAppChannels,
      queryFn: () => store.listWhatsAppChannels(),
      staleTime: SETTINGS_STALE_TIME_IN_MS,
    }),
};

export function useStoreSettings() {
  const { store } = useDependencies();
  return useQuery(storeQueries.settings(store));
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
  return useQuery(storeQueries.navigation(store));
}

export function useFaq() {
  const { store } = useDependencies();
  return useQuery(storeQueries.faq(store));
}

export function useInstitutionalPage(slug: string) {
  const { store } = useDependencies();
  return useQuery(storeQueries.institutionalPage(store, slug));
}

export function useWhatsAppChannels() {
  const { store } = useDependencies();
  return useQuery(storeQueries.whatsAppChannels(store));
}

export function useNewsletterSubscription() {
  const { store } = useDependencies();
  return useMutation({ mutationFn: (email: string) => store.subscribeNewsletter(email) });
}
