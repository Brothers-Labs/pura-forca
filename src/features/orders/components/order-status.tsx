import { Check } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/shared/components/app-text';
import { Badge } from '@/shared/components/badge';
import { colors, radius, spacing } from '@/shared/theme';
import { formatDateTime } from '@/shared/utils/date';

import type { Order, OrderStatus } from '../models/order.schema';
import { orderProgressSteps } from '../services/order.service';

export const orderStatusLabels: Readonly<Record<OrderStatus, string>> = {
  awaiting_payment: 'Aguardando pagamento',
  payment_approved: 'Pagamento aprovado',
  in_separation: 'Em separação',
  shipped: 'Enviado',
  delivered: 'Entregue',
  cancelled: 'Cancelado',
  refunded: 'Estornado',
};

const statusTones = {
  awaiting_payment: 'warning',
  payment_approved: 'info',
  in_separation: 'info',
  shipped: 'info',
  delivered: 'success',
  cancelled: 'danger',
  refunded: 'neutral',
} as const satisfies Record<OrderStatus, string>;

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return <Badge label={orderStatusLabels[status]} tone={statusTones[status]} />;
}

/** Visual timeline; every step carries a text label so state never relies on color alone. */
export function OrderTimeline({ order }: { order: Order }) {
  const isTerminated = order.status === 'cancelled' || order.status === 'refunded';
  const reachedAt = new Map(order.statusHistory.map((entry) => [entry.status, entry.occurredAt]));
  const steps: readonly OrderStatus[] = isTerminated
    ? [...orderProgressSteps.filter((step) => reachedAt.has(step)), order.status]
    : orderProgressSteps;

  return (
    <View style={styles.timeline} role="list" aria-label="Andamento do pedido">
      {steps.map((step, index) => {
        const occurredAt = reachedAt.get(step);
        const isDone = occurredAt !== undefined;
        return (
          <View key={step} style={styles.step} role="listitem">
            <View style={styles.markerColumn}>
              <View style={[styles.marker, isDone && styles.markerDone]}>
                {isDone ? <Check size={12} color={colors.textInverse} strokeWidth={3} /> : null}
              </View>
              {index < steps.length - 1 ? (
                <View style={[styles.line, isDone && styles.lineDone]} />
              ) : null}
            </View>
            <View style={styles.stepText}>
              <AppText
                variant={isDone ? 'bodyStrong' : 'body'}
                color={isDone ? 'textPrimary' : 'textMuted'}
              >
                {orderStatusLabels[step]}
              </AppText>
              <AppText variant="caption" color="textSecondary">
                {occurredAt ? formatDateTime(occurredAt) : 'Pendente'}
              </AppText>
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  timeline: { gap: 0 },
  step: { flexDirection: 'row', gap: spacing.md, minHeight: 56 },
  markerColumn: { alignItems: 'center', width: 20 },
  marker: {
    width: 20,
    height: 20,
    borderRadius: radius.pill,
    borderWidth: 2,
    borderColor: colors.borderStrong,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  markerDone: { backgroundColor: colors.dark, borderColor: colors.dark },
  line: { flex: 1, width: 2, backgroundColor: colors.border },
  lineDone: { backgroundColor: colors.dark },
  stepText: { flex: 1, paddingBottom: spacing.md },
});
