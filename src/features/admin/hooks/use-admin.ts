import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { useMemo } from 'react';

import { queryKeys } from '@/core/api/query-keys';
import { useDependencies } from '@/core/providers/dependencies-context';
import { useSession } from '@/features/auth/hooks/use-auth';
import type { WhatsAppOrderStatus } from '@/features/checkout/models/whatsapp-order.schema';
import type { OrderStatus } from '@/features/orders/models/order.schema';
import type { CommissionStatus } from '@/features/partners/models/partner.schema';

import { toReferenceOptions, type ReferenceResource } from '../models/reference-option';
import type { AdminEntityMap, AdminResource } from '../repositories/admin.repository';

function useIsAdmin() {
  return useSession().hasRole('admin');
}

/**
 * Admin edits affect public data, so storefront caches are invalidated too: this is how
 * changes become visible on the Home and catalog through the data layer.
 */
function invalidateStorefront(queryClient: QueryClient) {
  return Promise.all(
    [
      queryKeys.admin.all,
      queryKeys.home,
      queryKeys.products.all,
      queryKeys.categories,
      queryKeys.brands,
      queryKeys.storeSettings,
      queryKeys.whatsAppChannels,
    ].map((queryKey) => queryClient.invalidateQueries({ queryKey })),
  );
}

export function useAdminDashboard() {
  const { admin } = useDependencies();
  return useQuery({
    queryKey: queryKeys.admin.dashboard,
    queryFn: () => admin.getDashboard(),
    enabled: useIsAdmin(),
  });
}

export function useAdminResource<Resource extends AdminResource>(resource: Resource) {
  const { admin } = useDependencies();
  return useQuery({
    queryKey: queryKeys.admin.resource(resource),
    queryFn: () => admin.list(resource),
    enabled: useIsAdmin(),
  });
}

/** Records of a resource as choices for the fields that link to it by id. */
export function useReferenceOptions(resource: ReferenceResource) {
  const records = useAdminResource(resource);
  const options = useMemo(() => toReferenceOptions(records.data ?? []), [records.data]);
  return { options, isLoading: records.isPending };
}
export function useAdminSave<Resource extends AdminResource>(resource: Resource) {
  const { admin } = useDependencies();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (entity: unknown) => admin.save(resource, entity),
    onSuccess: () => invalidateStorefront(queryClient),
  });
}

export function useAdminRemove(resource: AdminResource) {
  const { admin } = useDependencies();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => admin.remove(resource, id),
    onSuccess: () => invalidateStorefront(queryClient),
  });
}

/** Saves several records of a resource; the result lists what failed instead of throwing. */
export function useAdminSaveMany<Resource extends AdminResource>(resource: Resource) {
  const { admin } = useDependencies();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (entities: readonly AdminEntityMap[Resource][]) =>
      admin.saveMany(resource, entities),
    // Partial batches changed data too, so the caches refresh whatever the outcome.
    onSettled: () => invalidateStorefront(queryClient),
  });
}

export function useAdminRemoveMany(resource: AdminResource) {
  const { admin } = useDependencies();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (ids: readonly string[]) => admin.removeMany(resource, ids),
    onSettled: () => invalidateStorefront(queryClient),
  });
}

/** Online checkout orders; never requested from a data source without online checkout. */
export function useAdminOrders() {
  const { admin, capabilities } = useDependencies();
  return useQuery({
    queryKey: queryKeys.admin.orders,
    queryFn: () => admin.listOrders(),
    enabled: useIsAdmin() && capabilities.onlineCheckout,
  });
}

export function useUpdateOrderStatus() {
  const { admin } = useDependencies();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ orderId, status }: { orderId: string; status: OrderStatus }) =>
      admin.updateOrderStatus(orderId, status, null),
    onSuccess: () => invalidateStorefront(queryClient),
  });
}

export function useAdminWhatsAppOrders() {
  const { admin } = useDependencies();
  return useQuery({
    queryKey: queryKeys.admin.whatsAppOrders,
    queryFn: () => admin.listWhatsAppOrders(),
    enabled: useIsAdmin(),
  });
}

export function useUpdateWhatsAppOrderStatus() {
  const { admin } = useDependencies();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      whatsAppOrderId,
      status,
    }: {
      whatsAppOrderId: string;
      status: WhatsAppOrderStatus;
    }) => admin.updateWhatsAppOrderStatus(whatsAppOrderId, status),
    // Converting deducts stock, so the dashboard, the stock screens and the storefront refresh too.
    onSuccess: () => invalidateStorefront(queryClient),
  });
}

export function useAdminCustomers() {
  const { admin } = useDependencies();
  return useQuery({
    queryKey: queryKeys.admin.customers,
    queryFn: () => admin.listCustomerDirectory(),
    enabled: useIsAdmin(),
  });
}

export function useAdminCommissions() {
  const { admin } = useDependencies();
  return useQuery({
    queryKey: queryKeys.admin.commissions,
    queryFn: () => admin.listCommissions(),
    enabled: useIsAdmin(),
  });
}

export function useUpdateCommissionStatus() {
  const { admin } = useDependencies();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ commissionId, status }: { commissionId: string; status: CommissionStatus }) =>
      admin.updateCommissionStatus(commissionId, status),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.admin.all }),
  });
}

export function useAdminSettings() {
  const { admin } = useDependencies();
  return useQuery({
    queryKey: queryKeys.admin.settings,
    queryFn: () => admin.getSettings(),
    enabled: useIsAdmin(),
  });
}

export function useSaveSettings() {
  const { admin } = useDependencies();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: unknown) => admin.saveSettings(input),
    onSuccess: () => invalidateStorefront(queryClient),
  });
}

export function useResetDemoData() {
  const { admin } = useDependencies();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => admin.resetDemoData(),
    onSuccess: () => queryClient.invalidateQueries(),
  });
}
