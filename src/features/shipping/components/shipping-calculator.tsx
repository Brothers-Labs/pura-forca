import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { getErrorMessage } from '@/core/errors/app-error';
import { AppText } from '@/shared/components/app-text';
import { Button } from '@/shared/components/button';
import { TextField } from '@/shared/components/text-field';
import { spacing } from '@/shared/theme';
import { formatPostalCode, isValidPostalCode, onlyDigits } from '@/shared/utils/document';

import { useShippingQuote } from '../hooks/use-shipping';
import type { ShippingOption } from '../models/shipping.schema';
import type { ShippingQuoteItem } from '../services/shipping.service';
import { ShippingOptionsList } from './shipping-options-list';

interface ShippingCalculatorProps {
  readonly items: readonly ShippingQuoteItem[];
  readonly initialPostalCode?: string;
  readonly selectedOptionId?: string | null;
  /** When provided, options become selectable (cart); otherwise read-only (product page). */
  readonly onSelect?: (postalCode: string, option: ShippingOption) => void;
}

export function ShippingCalculator({
  items,
  initialPostalCode = '',
  selectedOptionId,
  onSelect,
}: ShippingCalculatorProps) {
  const [postalCode, setPostalCode] = useState(formatPostalCode(initialPostalCode));
  const [validationError, setValidationError] = useState<string | null>(null);
  const quote = useShippingQuote();

  const calculate = () => {
    if (!isValidPostalCode(postalCode)) {
      setValidationError('Informe um CEP válido com 8 dígitos.');
      return;
    }
    setValidationError(null);
    quote.mutate({ postalCode: onlyDigits(postalCode), items });
  };

  return (
    <View style={styles.container}>
      <View style={styles.form}>
        <TextField
          label="Calcular frete"
          value={postalCode}
          onChangeText={setPostalCode}
          formatValue={formatPostalCode}
          keyboardType="number-pad"
          placeholder="00000-000"
          maxLength={9}
          error={validationError}
          onSubmitEditing={calculate}
          autoComplete="postal-code"
          testID="shipping-postal-code"
        />
        <Button
          label="Calcular"
          variant="secondary"
          onPress={calculate}
          isLoading={quote.isPending}
          disabled={items.length === 0}
          testID="shipping-calculate"
        />
      </View>
      <View accessibilityLiveRegion="polite">
        {quote.isError ? (
          <AppText variant="small" color="danger" role="alert" testID="shipping-error">
            {getErrorMessage(quote.error)}
          </AppText>
        ) : null}
        {quote.data ? (
          <ShippingOptionsList
            options={quote.data.options}
            selectedId={selectedOptionId}
            onSelect={onSelect ? (option) => onSelect(quote.data.postalCode, option) : undefined}
          />
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.md },
  form: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
});
