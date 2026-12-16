import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useMemo } from 'react';

import { useDependencies } from '@/core/providers/dependencies-context';
import type { Order } from '@/features/orders/models/order.schema';
import { useIsHydrated } from '@/shared/hooks/use-is-hydrated';

import {
  comparePeriods,
  DEFAULT_REPORT_PERIOD,
  parseReportPeriod,
  type ReportPeriodKey,
} from '../utils/period-report';
import { useAdminOrders, useAdminWhatsAppOrders } from './use-admin';

/** The dashboard period lives in the URL (`?periodo=30-dias`), so a shared link opens on it. */
export function useReportPeriod() {
  const { periodo } = useLocalSearchParams<{ periodo?: string }>();
  // The static page is prerendered without a query, so the URL is applied after hydration.
  const period = parseReportPeriod(useIsHydrated() ? periodo : undefined);
  const setPeriod = useCallback(
    (next: ReportPeriodKey) =>
      router.setParams({ periodo: next === DEFAULT_REPORT_PERIOD ? undefined : next }),
    [],
  );
  return { period, setPeriod };
}

const NO_ORDERS: readonly Order[] = [];

/**
 * Orders and WhatsApp orders of the selected period against the previous one. "Now" is taken
 * when the data or the period changes, which is when the comparison is recomputed. Without
 * online checkout there are no orders to wait for, only WhatsApp ones.
 */
export function useAdminPeriodComparison(period: ReportPeriodKey) {
  const { capabilities } = useDependencies();
  const hasOnlineOrders = capabilities.onlineCheckout;
  const orders = useAdminOrders();
  const whatsAppOrders = useAdminWhatsAppOrders();
  const onlineOrders = hasOnlineOrders ? orders.data : NO_ORDERS;
  const comparison = useMemo(
    () =>
      onlineOrders && whatsAppOrders.data
        ? comparePeriods(onlineOrders, whatsAppOrders.data, period, new Date())
        : null,
    [onlineOrders, whatsAppOrders.data, period],
  );
  const { refetch: refetchOrders } = orders;
  const { refetch: refetchWhatsAppOrders } = whatsAppOrders;
  const refetch = useCallback(
    () => Promise.all([hasOnlineOrders ? refetchOrders() : null, refetchWhatsAppOrders()]),
    [hasOnlineOrders, refetchOrders, refetchWhatsAppOrders],
  );
  return {
    comparison,
    hasOnlineOrders,
    isPending: (hasOnlineOrders && orders.isPending) || whatsAppOrders.isPending,
    error: (hasOnlineOrders ? orders.error : null) ?? whatsAppOrders.error,
    refetch,
  };
}
