import { router } from 'expo-router';
import { CircleCheck, Clock } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { useSession } from '@/features/auth/hooks/use-auth';
import { OrderStatusBadge } from '@/features/orders/components/order-status';
import type { Order } from '@/features/orders/models/order.schema';
import { AppText } from '@/shared/components/app-text';
import { Button } from '@/shared/components/button';
import { Surface, SummaryRow } from '@/shared/components/surface';
import { colors, radius, spacing } from '@/shared/theme';
import { formatDateTime } from '@/shared/utils/date';
import { formatCurrency } from '@/shared/utils/money';

function PaymentInstructions({ order }: { order: Order }) {
  const instructions = order.payment.instructions;
  if (!instructions) return null;
  if (instructions.type === 'card')
    return <AppText variant="small">{instructions.message}</AppText>;
  const code =
    instructions.type === 'pix' ? instructions.copyPasteCode : instructions.digitableLine;
  const deadline = instructions.type === 'pix' ? instructions.expiresAt : instructions.dueDate;
  return (
    <View style={styles.instructions}>
      <AppText variant="label">
        {instructions.type === 'pix' ? 'Código Pix (copia e cola)' : 'Linha digitável do boleto'}
      </AppText>
      <AppText variant="small" selectable style={styles.code} testID="payment-code">
        {code}
      </AppText>
      <AppText variant="caption" color="textSecondary">
        Válido até {formatDateTime(deadline)}.
      </AppText>
      {instructions.isDemonstration ? (
        <AppText variant="caption" color="danger">
          Código demonstrativo, sem valor de pagamento. Não realize transferências.
        </AppText>
      ) : null}
    </View>
  );
}

export function OrderConfirmation({ order }: { order: Order }) {
  const { isAuthenticated } = useSession();
  const isPaid = order.payment.status === 'approved';
  const Icon = isPaid ? CircleCheck : Clock;

  return (
    <Surface style={styles.surface}>
      <View style={styles.header} accessibilityLiveRegion="polite">
        <Icon size={40} color={isPaid ? colors.success : colors.warning} strokeWidth={1.5} />
        <AppText variant="heading1" role="heading" aria-level={1} align="center">
          {isPaid ? 'Pedido confirmado' : 'Pedido recebido'}
        </AppText>
        <AppText align="center" color="textSecondary">
          Número do pedido{' '}
          <AppText variant="bodyStrong" testID="order-number">
            {order.number}
          </AppText>
        </AppText>
        <OrderStatusBadge status={order.status} />
      </View>
      <PaymentInstructions order={order} />
      <View style={styles.summary}>
        {order.items.map((item) => (
          <SummaryRow
            key={item.id}
            label={`${item.quantity}x ${item.name}${item.variantName ? ` (${item.variantName})` : ''}`}
            value={formatCurrency(item.totalInCents)}
          />
        ))}
        <SummaryRow
          label="Frete"
          value={
            order.totals.shippingInCents === 0
              ? 'Grátis'
              : formatCurrency(order.totals.shippingInCents)
          }
        />
        {order.totals.discountInCents + order.totals.paymentDiscountInCents > 0 ? (
          <SummaryRow
            label="Descontos"
            value={`- ${formatCurrency(order.totals.discountInCents + order.totals.paymentDiscountInCents)}`}
          />
        ) : null}
        <SummaryRow label="Total" value={formatCurrency(order.totals.totalInCents)} isEmphasized />
      </View>
      <View style={styles.actions}>
        {isAuthenticated ? (
          <Button
            label="Acompanhar pedido"
            onPress={() => router.push(`/pedidos/${order.id}`)}
            testID="view-order"
          />
        ) : (
          <Button
            label="Acompanhar pedido"
            onPress={() =>
              router.push({ pathname: '/pedidos/rastrear', params: { numero: order.number } })
            }
            testID="view-order"
          />
        )}
        <Button label="Continuar comprando" variant="secondary" onPress={() => router.push('/')} />
      </View>
    </Surface>
  );
}

const styles = StyleSheet.create({
  surface: { maxWidth: 640, alignSelf: 'center', width: '100%' },
  header: { alignItems: 'center', gap: spacing.sm },
  instructions: {
    gap: spacing.xs,
    padding: spacing.lg,
    borderRadius: radius.md,
    backgroundColor: colors.backgroundSecondary,
  },
  code: { fontFamily: 'monospace' },
  summary: { gap: spacing.xs },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, justifyContent: 'center' },
});
