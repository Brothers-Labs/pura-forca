import { StyleSheet, View } from 'react-native';

import { AppText } from '@/shared/components/app-text';
import { RadioOption } from '@/shared/components/selection-controls';
import { spacing } from '@/shared/theme';
import { formatCurrency } from '@/shared/utils/money';
import { pluralize } from '@/shared/utils/text';

import type { ShippingOption } from '../models/shipping.schema';

export function formatDeliveryEstimate(option: ShippingOption): string {
  if (option.serviceType === 'pickup') return 'Retirada disponível em até 1 dia útil';
  return `Entrega em até ${pluralize(option.estimatedBusinessDays, 'dia útil', 'dias úteis')}`;
}

export function formatShippingPrice(option: ShippingOption): string {
  return option.priceInCents === 0 ? 'Grátis' : formatCurrency(option.priceInCents);
}

export function ShippingOptionsList({
  options,
  selectedId,
  onSelect,
}: {
  options: readonly ShippingOption[];
  selectedId?: string | null;
  onSelect?: (option: ShippingOption) => void;
}) {
  if (options.length === 0) {
    return (
      <AppText variant="small" color="textSecondary">
        Nenhuma modalidade de entrega disponível para este CEP.
      </AppText>
    );
  }
  return (
    <View style={styles.list} role="radiogroup" aria-label="Modalidades de entrega">
      {options.map((option) => {
        const description = (
          <>
            <AppText variant="caption" color="textSecondary">
              {option.carrier} · {formatDeliveryEstimate(option)}
            </AppText>
            {option.isFreeShipping ? (
              <AppText variant="caption" color="success">
                Frete grátis aplicado ({formatCurrency(option.originalPriceInCents)} de economia)
              </AppText>
            ) : null}
          </>
        );
        const label = `${option.serviceName} — ${formatShippingPrice(option)}`;
        if (!onSelect) {
          return (
            <View key={option.id} style={styles.readonly}>
              <AppText variant="bodyStrong">{label}</AppText>
              {description}
            </View>
          );
        }
        return (
          <RadioOption
            key={option.id}
            label={label}
            description={description}
            isSelected={selectedId === option.id}
            onToggle={() => onSelect(option)}
            testID={`shipping-option-${option.id}`}
          />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.sm },
  readonly: { gap: spacing.xxs },
});
