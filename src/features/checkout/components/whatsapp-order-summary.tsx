import { StyleSheet, View } from 'react-native';

import { AppText } from '@/shared/components/app-text';
import { Badge, type BadgeTone } from '@/shared/components/badge';
import { Surface, SummaryRow } from '@/shared/components/surface';
import { spacing } from '@/shared/theme';
import { formatDate } from '@/shared/utils/date';
import { formatCurrency } from '@/shared/utils/money';

import type { WhatsAppOrder, WhatsAppOrderStatus } from '../models/whatsapp-order.schema';

/** How the customer sees each stage; the sales terms (lost, converted) stay in the admin. */
const customerStatusLabels: Readonly<Record<WhatsAppOrderStatus, string>> = {
  awaiting_contact: 'Aguardando atendimento',
  in_negotiation: 'Em atendimento',
  converted: 'Confirmado',
  lost: 'Não concluído',
  expired: 'Encerrado',
};

const customerStatusTones: Readonly<Record<WhatsAppOrderStatus, BadgeTone>> = {
  awaiting_contact: 'warning',
  in_negotiation: 'info',
  converted: 'success',
  lost: 'neutral',
  expired: 'neutral',
};

function describeItemCount(count: number): string {
  return `${count} ${count === 1 ? 'item' : 'itens'}`;
}

/** A WhatsApp order as the customer sees it in "Meus pedidos". */
export function WhatsAppOrderSummary({ order }: { order: WhatsAppOrder }) {
  const itemCount = order.items.reduce((total, item) => total + item.quantity, 0);
  return (
    <View testID={`whatsapp-order-${order.number}`}>
      <Surface style={styles.card}>
        <View style={styles.header}>
          <AppText variant="bodyStrong">Pedido {order.number}</AppText>
          <Badge
            label={customerStatusLabels[order.status]}
            tone={customerStatusTones[order.status]}
          />
        </View>
        <AppText variant="small" color="textSecondary">
          {formatDate(order.createdAt)} · {describeItemCount(itemCount)} · pelo WhatsApp
        </AppText>
        {order.items.map((item) => (
          <SummaryRow
            key={`${item.productId}:${item.variantId ?? ''}`}
            label={`${item.quantity}x ${item.name}${item.variantName ? ` (${item.variantName})` : ''}`}
            value={formatCurrency(item.totalInCents)}
          />
        ))}
        {order.coupon ? (
          <SummaryRow
            label={`Cupom ${order.coupon.code}`}
            value={`- ${formatCurrency(order.totals.discountInCents)}`}
          />
        ) : null}
        <SummaryRow
          label="Total estimado"
          value={formatCurrency(order.totals.estimatedTotalInCents)}
          isEmphasized
        />
      </Surface>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.xs },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
});
