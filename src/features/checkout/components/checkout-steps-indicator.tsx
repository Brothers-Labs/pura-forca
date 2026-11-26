import { StyleSheet, View } from 'react-native';

import { AppText } from '@/shared/components/app-text';
import { colors, radius, spacing } from '@/shared/theme';

import { checkoutSteps, type CheckoutStep } from '../models/checkout.schema';

export const checkoutStepLabels: Readonly<Record<CheckoutStep, string>> = {
  identification: 'Identificação',
  address: 'Endereço',
  shipping: 'Frete',
  payment: 'Pagamento',
  review: 'Revisão',
};

export function CheckoutStepsIndicator({ current }: { current: CheckoutStep }) {
  const currentIndex = checkoutSteps.indexOf(current);
  return (
    <View style={styles.row} role="list" aria-label="Etapas do checkout">
      {checkoutSteps.map((step, index) => {
        const isActive = index === currentIndex;
        const isDone = index < currentIndex;
        return (
          <View
            key={step}
            style={styles.step}
            role="listitem"
            aria-current={isActive ? 'step' : undefined}
          >
            <View style={[styles.number, (isActive || isDone) && styles.numberActive]}>
              <AppText
                variant="caption"
                color={isActive || isDone ? 'textInverse' : 'textSecondary'}
              >
                {index + 1}
              </AppText>
            </View>
            <AppText variant="caption" color={isActive ? 'textPrimary' : 'textSecondary'}>
              {checkoutStepLabels[step]}
              {isDone ? ' (concluída)' : ''}
            </AppText>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.lg },
  step: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  number: {
    width: 24,
    height: 24,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
  numberActive: { backgroundColor: colors.dark },
});
