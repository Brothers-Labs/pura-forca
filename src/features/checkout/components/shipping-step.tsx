import { useCallback, useEffect, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { getErrorMessage } from '@/core/errors/app-error';
import type { CartItem } from '@/features/cart/models/cart.types';
import { ShippingOptionsList } from '@/features/shipping/components/shipping-options-list';
import { useShippingQuote } from '@/features/shipping/hooks/use-shipping';
import type { ShippingOption } from '@/features/shipping/models/shipping.schema';
import { AppText } from '@/shared/components/app-text';
import { Button } from '@/shared/components/button';
import { ListSkeleton } from '@/shared/components/state-views';
import { spacing } from '@/shared/theme';

export function ShippingStep({
  postalCode,
  items,
  selectedOptionId,
  onSelect,
  onContinue,
}: {
  postalCode: string;
  items: readonly CartItem[];
  selectedOptionId: string | null;
  onSelect: (option: ShippingOption) => void;
  onContinue: () => void;
}) {
  const quote = useShippingQuote();
  const { mutate } = quote;
  const quoteItems = useMemo(
    () =>
      items.map((item) => ({
        productId: item.productId,
        variantId: item.variantId,
        quantity: item.quantity,
      })),
    [items],
  );
  const requestQuote = useCallback(
    () => mutate({ postalCode, items: quoteItems }),
    [mutate, postalCode, quoteItems],
  );

  // Re-quotes whenever the destination or the cart changes; quotes are never reused from cache.
  useEffect(() => {
    requestQuote();
  }, [requestQuote]);

  return (
    <View style={styles.container}>
      {quote.isPending ? <ListSkeleton label="Calculando frete…" rows={2} /> : null}
      {quote.isError ? (
        <View style={styles.error} role="alert">
          <AppText color="danger" testID="checkout-shipping-error">
            {getErrorMessage(quote.error)}
          </AppText>
          <Button label="Tentar novamente" variant="secondary" size="sm" onPress={requestQuote} />
        </View>
      ) : null}
      {quote.data ? (
        <ShippingOptionsList
          options={quote.data.options}
          selectedId={selectedOptionId}
          onSelect={onSelect}
        />
      ) : null}
      <Button
        label="Continuar"
        disabled={!selectedOptionId || !quote.data}
        onPress={onContinue}
        testID="checkout-shipping-next"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.lg },
  error: { gap: spacing.sm, alignItems: 'flex-start' },
});
