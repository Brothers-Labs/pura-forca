import { StyleSheet, View } from 'react-native';

import {
  calculateInstallmentPlan,
  calculatePercentageOf,
  formatCurrency,
} from '@/shared/utils/money';
import { spacing } from '@/shared/theme';

import { AppText } from './app-text';

export interface PriceConditions {
  readonly maxInstallments: number;
  readonly minInstallmentInCents: number;
  readonly pixDiscountPercentage: number;
}

export interface PriceProps {
  readonly priceInCents: number;
  readonly compareAtPriceInCents?: number | null;
  readonly conditions?: PriceConditions | null;
  readonly size?: 'md' | 'lg';
  readonly showPix?: boolean;
}

export function Price({
  priceInCents,
  compareAtPriceInCents = null,
  conditions = null,
  size = 'md',
  showPix = false,
}: PriceProps) {
  const isOnSale = compareAtPriceInCents !== null && compareAtPriceInCents > priceInCents;
  const plan = conditions
    ? calculateInstallmentPlan(
        priceInCents,
        conditions.maxInstallments,
        conditions.minInstallmentInCents,
      )
    : null;
  const pixPrice =
    conditions && conditions.pixDiscountPercentage > 0
      ? priceInCents - calculatePercentageOf(priceInCents, conditions.pixDiscountPercentage)
      : null;

  return (
    <View style={styles.container}>
      {isOnSale ? (
        <AppText
          variant="caption"
          color="textSecondary"
          style={styles.compareAt}
          accessibilityLabel={`Preço anterior ${formatCurrency(compareAtPriceInCents)}`}
        >
          {formatCurrency(compareAtPriceInCents)}
        </AppText>
      ) : null}
      <AppText
        variant={size === 'lg' ? 'priceLarge' : 'price'}
        accessibilityLabel={`${isOnSale ? 'Preço promocional' : 'Preço'} ${formatCurrency(priceInCents)}`}
      >
        {formatCurrency(priceInCents)}
      </AppText>
      {plan && plan.installments > 1 ? (
        <AppText variant="small" color="textSecondary">
          ou {plan.installments}x de {formatCurrency(plan.installmentValueInCents)}
        </AppText>
      ) : null}
      {showPix && pixPrice !== null ? (
        <AppText variant="small" color="textSecondary">
          {formatCurrency(pixPrice)} no Pix
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.xxs },
  compareAt: { textDecorationLine: 'line-through' },
});
