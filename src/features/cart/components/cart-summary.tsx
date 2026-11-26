import { StyleSheet, View } from 'react-native';

import { AppText } from '@/shared/components/app-text';
import { Divider, SummaryRow } from '@/shared/components/surface';
import { spacing } from '@/shared/theme';
import { formatCurrency } from '@/shared/utils/money';
import { pluralize } from '@/shared/utils/text';

import type { CartTotals } from '../models/cart.types';

export function CartSummary({
  totals,
  hasShipping,
  paymentDiscountLabel = 'Desconto do pagamento',
}: {
  totals: CartTotals;
  hasShipping: boolean;
  paymentDiscountLabel?: string;
}) {
  return (
    <View style={styles.container}>
      <SummaryRow
        label={`Subtotal (${pluralize(totals.itemsCount, 'item', 'itens')})`}
        value={formatCurrency(totals.subtotalInCents)}
      />
      {totals.discountInCents > 0 ? (
        <SummaryRow
          label="Desconto do cupom"
          value={`- ${formatCurrency(totals.discountInCents)}`}
        />
      ) : null}
      {totals.paymentDiscountInCents > 0 ? (
        <SummaryRow
          label={paymentDiscountLabel}
          value={`- ${formatCurrency(totals.paymentDiscountInCents)}`}
        />
      ) : null}
      <SummaryRow
        label="Frete"
        value={
          hasShipping
            ? totals.shippingInCents === 0
              ? 'Grátis'
              : formatCurrency(totals.shippingInCents)
            : 'A calcular'
        }
      />
      <Divider />
      <SummaryRow
        label="Total"
        value={formatCurrency(totals.totalInCents)}
        isEmphasized
        testID="cart-total"
      />
      <AppText variant="caption" color="textSecondary">
        Valores confirmados na finalização do pedido.
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.sm },
});
