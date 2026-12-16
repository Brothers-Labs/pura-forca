import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { getErrorMessage } from '@/core/errors/app-error';
import { AppText } from '@/shared/components/app-text';
import { Button } from '@/shared/components/button';
import { colors, fontFamilies, layout, radius, spacing } from '@/shared/theme';

import { useNewsletterSubscription } from '../hooks/use-store';

/** (row height 44 − small button height 36) / 2 */
const NEWSLETTER_ROW_PADDING = 4;

export function NewsletterForm() {
  const [email, setEmail] = useState('');
  const subscription = useNewsletterSubscription();

  const submit = () => {
    subscription.mutate(email, { onSuccess: () => setEmail('') });
  };

  return (
    <View style={styles.container}>
      <View style={styles.row}>
        <TextInput
          value={email}
          onChangeText={setEmail}
          placeholder="Digite seu e-mail"
          placeholderTextColor={colors.textMuted}
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          accessibilityLabel="E-mail para receber ofertas"
          onSubmitEditing={submit}
          style={styles.input}
        />
        <Button
          label="Assinar"
          size="sm"
          variant="secondary"
          onPress={submit}
          isLoading={subscription.isPending}
        />
      </View>
      <View accessibilityLiveRegion="polite">
        {subscription.isSuccess ? (
          <AppText variant="caption" color="textInverse">
            Inscrição registrada. Você poderá cancelar quando quiser.
          </AppText>
        ) : null}
        {subscription.isError ? (
          <AppText variant="caption" color="textInverse" role="alert">
            {getErrorMessage(subscription.error)}
          </AppText>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.xs },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.background,
    borderRadius: radius.pill,
    paddingLeft: spacing.lg,
    // Even padding around children as tall as the small button keeps it centered in the pill:
    // the shared Button pins itself to the top of a row (alignSelf: flex-start).
    paddingRight: NEWSLETTER_ROW_PADDING,
    paddingVertical: NEWSLETTER_ROW_PADDING,
  },
  input: {
    flex: 1,
    minHeight: layout.minTouchTarget - NEWSLETTER_ROW_PADDING * 2,
    minWidth: 0,
    fontFamily: fontFamilies.regular,
    color: colors.textPrimary,
  },
});
