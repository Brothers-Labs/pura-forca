import { X } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useDependencies } from '@/core/providers/dependencies-context';
import type { SalesChannel } from '@/features/coupons/models/coupon.schema';
import { AppText } from '@/shared/components/app-text';
import { Button } from '@/shared/components/button';
import { IconButton } from '@/shared/components/icon-button';
import { TextField } from '@/shared/components/text-field';
import { spacing } from '@/shared/theme';
import { formatCurrency } from '@/shared/utils/money';

import { useCartSummary } from '../hooks/use-cart';
import { useCartStore } from '../store/cart.store';

/** Hidden while the data source cannot validate coupons, so none is promised at checkout. */
export function CouponInput({ channel = 'site' }: { readonly channel?: SalesChannel }) {
  const { capabilities, cartQuotes } = useDependencies();
  return capabilities.coupons || (channel === 'whatsapp' && Boolean(cartQuotes)) ? (
    <CouponField channel={channel} />
  ) : null;
}

function CouponField({ channel }: { readonly channel: SalesChannel }) {
  const [code, setCode] = useState('');
  const { couponCode, couponValidation, isValidatingCoupon } = useCartSummary({ channel });
  const applyCoupon = useCartStore((state) => state.applyCoupon);
  const removeCoupon = useCartStore((state) => state.removeCoupon);

  if (couponCode) {
    return (
      <View style={styles.applied} testID="coupon-applied">
        <View style={styles.appliedText}>
          <AppText variant="bodyStrong">Cupom {couponCode}</AppText>
          <View accessibilityLiveRegion="polite">
            {isValidatingCoupon ? (
              <AppText variant="caption" color="textSecondary">
                Validando cupom…
              </AppText>
            ) : couponValidation?.valid ? (
              <AppText variant="caption" color="success">
                {couponValidation.freeShipping
                  ? 'Frete grátis aplicado.'
                  : `Desconto de ${formatCurrency(couponValidation.discountInCents)} aplicado.`}
              </AppText>
            ) : couponValidation ? (
              <AppText variant="caption" color="danger" role="alert" testID="coupon-error">
                {couponValidation.message}
              </AppText>
            ) : null}
          </View>
        </View>
        <IconButton
          icon={X}
          accessibilityLabel={`Remover cupom ${couponCode}`}
          onPress={removeCoupon}
        />
      </View>
    );
  }

  const submit = () => {
    if (!code.trim()) return;
    applyCoupon(code);
    setCode('');
  };

  return (
    <TextField
      label="Cupom de desconto"
      value={code}
      onChangeText={setCode}
      autoCapitalize="characters"
      placeholder="Digite o código"
      onSubmitEditing={submit}
      testID="coupon-input"
      trailingAction={
        <Button label="Aplicar" variant="secondary" onPress={submit} testID="coupon-submit" />
      }
    />
  );
}

const styles = StyleSheet.create({
  applied: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  appliedText: { flex: 1, gap: spacing.xxs },
});
