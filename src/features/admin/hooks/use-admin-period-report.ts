import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useMemo } from 'react';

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

/**
 * Orders and WhatsApp orders of the selected period against the previous one. "Now" is taken
 * when the data or the period changes, which is when the comparison is recomputed.
 */
export function useAdminPeriodComparison(period: ReportPeriodKey) {
  const orders = useAdminOrders();
  const whatsAppOrders = useAdminWhatsAppOrders();
  const comparison = useMemo(
    () =>
      orders.data && whatsAppOrders.data
        ? comparePeriods(orders.data, whatsAppOrders.data, period, new Date())
        : null,
    [orders.data, whatsAppOrders.data, period],
  );
  const { refetch: refetchOrders } = orders;
  const { refetch: refetchWhatsAppOrders } = whatsAppOrders;
  const refetch = useCallback(
    () => Promise.all([refetchOrders(), refetchWhatsAppOrders()]),
    [refetchOrders, refetchWhatsAppOrders],
  );
  return {
    comparison,
    isPending: orders.isPending || whatsAppOrders.isPending,
    error: orders.error ?? whatsAppOrders.error,
    refetch,
  };
}
