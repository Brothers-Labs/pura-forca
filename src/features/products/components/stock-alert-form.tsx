import { BellRing } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { getErrorMessage } from '@/core/errors/app-error';
import { useSession } from '@/features/auth/hooks/use-auth';
import { AppText } from '@/shared/components/app-text';
import { Button } from '@/shared/components/button';
import { TextField } from '@/shared/components/text-field';
import { colors, radius, spacing } from '@/shared/theme';

import { useStockAlertSubscription } from '../hooks/use-products';

interface StockAlertFormProps {
  readonly productId: string;
  readonly variantId: string | null;
}

/** Turns an out-of-stock page into a lead: the shopper is e-mailed when the item returns. */
export function StockAlertForm({ productId, variantId }: StockAlertFormProps) {
  const { user } = useSession();
  const [email, setEmail] = useState(user?.email ?? '');
  const subscription = useStockAlertSubscription();

  if (subscription.isSuccess) {
    return (
      <View style={styles.panel} accessibilityLiveRegion="polite" testID="stock-alert-success">
        <AppText variant="label">Pronto, avisaremos você.</AppText>
        <AppText variant="small" color="textSecondary">
          Enviaremos um e-mail para {subscription.variables.email.trim().toLowerCase()} assim que o
          produto voltar ao estoque.
        </AppText>
      </View>
    );
  }

  const submit = () => subscription.mutate({ productId, variantId, email });

  return (
    <View style={styles.panel}>
      <View style={styles.heading}>
        <BellRing size={18} color={colors.textPrimary} strokeWidth={1.8} />
        <AppText variant="label">Avise-me quando chegar</AppText>
      </View>
      <TextField
        label="Seu e-mail"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        inputMode="email"
        onSubmitEditing={submit}
        error={subscription.isError ? getErrorMessage(subscription.error) : null}
        testID="stock-alert-email"
      />
      <Button
        label="Quero ser avisado"
        variant="secondary"
        onPress={submit}
        isLoading={subscription.isPending}
        testID="stock-alert-submit"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.md,
    backgroundColor: colors.backgroundSecondary,
  },
  heading: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
});
