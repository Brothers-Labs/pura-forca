import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { PaymentMethod, PaymentMethodType } from '@/features/payments/models/payment.schema';
import { usePaymentMethods } from '@/features/payments/hooks/use-payment-methods';
import { AppText } from '@/shared/components/app-text';
import { Button } from '@/shared/components/button';
import { Chip, RadioOption } from '@/shared/components/selection-controls';
import { ErrorState, LoadingIndicator } from '@/shared/components/state-views';
import { TextField } from '@/shared/components/text-field';
import { colors, radius, spacing } from '@/shared/theme';
import { onlyDigits } from '@/shared/utils/document';
import { calculateInstallmentPlan, formatCurrency } from '@/shared/utils/money';

import {
  formatCardExpiry,
  formatCardNumber,
  paymentFormSchema,
  type CardForm,
  type PaymentForm,
} from '../models/payment-form.schema';

const emptyCard: CardForm = { holderName: '', number: '', expiry: '', securityCode: '' };

interface PaymentStepProps {
  readonly totalInCents: number;
  readonly maxInstallments: number;
  readonly minInstallmentInCents: number;
  readonly onMethodChange: (method: PaymentMethod | null) => void;
  readonly onSubmit: (payment: PaymentForm) => void;
  readonly isDemoMode: boolean;
}

export function PaymentStep({
  totalInCents,
  maxInstallments,
  minInstallmentInCents,
  onMethodChange,
  onSubmit,
  isDemoMode,
}: PaymentStepProps) {
  const methodsQuery = usePaymentMethods();
  const [methodType, setMethodType] = useState<PaymentMethodType | null>(null);
  const [installments, setInstallments] = useState(1);
  const [card, setCard] = useState<CardForm>(emptyCard);
  const [errors, setErrors] = useState<Partial<Record<keyof CardForm, string>>>({});

  if (methodsQuery.isPending) return <LoadingIndicator label="Carregando formas de pagamento…" />;
  if (methodsQuery.isError)
    return <ErrorState error={methodsQuery.error} onRetry={() => void methodsQuery.refetch()} />;

  const selectedMethod = methodsQuery.data.find((method) => method.type === methodType) ?? null;
  const isCard = methodType === 'credit_card' || methodType === 'debit_card';
  const plan = calculateInstallmentPlan(
    totalInCents,
    Math.min(maxInstallments, selectedMethod?.maxInstallments ?? 1),
    minInstallmentInCents,
  );

  const selectMethod = (method: PaymentMethod) => {
    setMethodType(method.type);
    setInstallments(1);
    onMethodChange(method);
  };

  const submit = () => {
    const candidate =
      methodType === 'credit_card'
        ? { method: methodType, installments, card }
        : methodType === 'debit_card'
          ? { method: methodType, card }
          : { method: methodType };
    const result = paymentFormSchema.safeParse(candidate);
    if (!result.success) {
      const fieldErrors: Partial<Record<keyof CardForm, string>> = {};
      for (const issue of result.error.issues) {
        const field = issue.path[1];
        if (typeof field === 'string' && field in emptyCard) {
          fieldErrors[field as keyof CardForm] ??= issue.message;
        }
      }
      setErrors(fieldErrors);
      return;
    }
    setErrors({});
    onSubmit(result.data);
  };

  const updateCard = (field: keyof CardForm, value: string) =>
    setCard((current) => ({ ...current, [field]: value }));

  return (
    <View style={styles.container}>
      <View style={styles.methods} role="radiogroup" aria-label="Forma de pagamento">
        {methodsQuery.data.map((method) => (
          <RadioOption
            key={method.id}
            label={
              method.discountPercentage > 0
                ? `${method.label} (${method.discountPercentage}% de desconto)`
                : method.label
            }
            description={
              <AppText variant="caption" color="textSecondary">
                {method.description}
              </AppText>
            }
            isSelected={method.type === methodType}
            onToggle={() => selectMethod(method)}
            testID={`payment-${method.type}`}
          />
        ))}
      </View>
      {isCard ? (
        <View style={styles.cardForm}>
          {isDemoMode ? (
            <View style={styles.notice}>
              <AppText variant="small">
                Ambiente demonstrativo: não digite dados reais. Use o cartão de teste 4111 1111 1111
                1111. Titular “RECUSADO” simula recusa e “PENDENTE” simula análise.
              </AppText>
            </View>
          ) : null}
          <TextField
            label="Nome impresso no cartão"
            value={card.holderName}
            onChangeText={(value) => updateCard('holderName', value)}
            autoCapitalize="characters"
            autoComplete="cc-name"
            error={errors.holderName}
            testID="card-holder"
          />
          <TextField
            label="Número do cartão"
            value={card.number}
            onChangeText={(value) => updateCard('number', value)}
            formatValue={formatCardNumber}
            keyboardType="number-pad"
            autoComplete="cc-number"
            error={errors.number}
            testID="card-number"
          />
          <View style={styles.row}>
            <TextField
              label="Validade"
              value={card.expiry}
              onChangeText={(value) => updateCard('expiry', value)}
              formatValue={formatCardExpiry}
              placeholder="MM/AA"
              keyboardType="number-pad"
              autoComplete="cc-exp"
              error={errors.expiry}
              testID="card-expiry"
            />
            <TextField
              label="CVV"
              value={card.securityCode}
              onChangeText={(value) => updateCard('securityCode', value)}
              formatValue={(value) => onlyDigits(value).slice(0, 4)}
              keyboardType="number-pad"
              autoComplete="cc-csc"
              secureTextEntry
              error={errors.securityCode}
              testID="card-cvv"
            />
          </View>
          {methodType === 'credit_card' && plan.installments > 1 ? (
            <View style={styles.installments}>
              <AppText variant="label">Parcelamento</AppText>
              <View style={styles.chips}>
                {Array.from({ length: plan.installments }, (_, index) => index + 1).map((count) => (
                  <Chip
                    key={count}
                    label={`${count}x de ${formatCurrency(Math.ceil(totalInCents / count))}`}
                    isSelected={installments === count}
                    onToggle={() => setInstallments(count)}
                  />
                ))}
              </View>
              <AppText variant="caption" color="textSecondary">
                Sem juros.
              </AppText>
            </View>
          ) : null}
        </View>
      ) : null}
      <Button
        label="Revisar pedido"
        disabled={!methodType}
        onPress={submit}
        testID="checkout-payment-next"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.lg },
  methods: { gap: spacing.sm },
  cardForm: { gap: spacing.md },
  row: { flexDirection: 'row', gap: spacing.md },
  installments: { gap: spacing.sm },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  notice: { backgroundColor: colors.warningSurface, borderRadius: radius.md, padding: spacing.md },
});
