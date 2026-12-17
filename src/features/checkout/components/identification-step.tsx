import { zodResolver } from '@hookform/resolvers/zod';
import { Link } from 'expo-router';
import { useForm } from 'react-hook-form';
import { StyleSheet, View } from 'react-native';

import { useSession } from '@/features/auth/hooks/use-auth';
import { AppText } from '@/shared/components/app-text';
import { Button } from '@/shared/components/button';
import { FormTextField } from '@/shared/components/form-text-field';
import { spacing } from '@/shared/theme';
import { formatCpf, formatPhone } from '@/shared/utils/document';

import {
  identificationFormSchema,
  type IdentificationForm,
  type IdentificationFormInput,
} from '../models/checkout.schema';

export function IdentificationStep({
  initialValue,
  onSubmit,
  loginRedirect = '/checkout',
  channel = 'online',
}: {
  initialValue: IdentificationForm | null;
  onSubmit: (value: IdentificationForm) => void;
  /** Where the "Entrar" link brings the customer back to after signing in. */
  loginRedirect?: string;
  /** WhatsApp orders are closed in the chat, where the invoice is arranged. */
  channel?: 'online' | 'whatsapp';
}) {
  const { user } = useSession();
  const { control, handleSubmit } = useForm<IdentificationFormInput, unknown, IdentificationForm>({
    resolver: zodResolver(identificationFormSchema),
    defaultValues: {
      name: initialValue?.name ?? user?.name ?? '',
      email: initialValue?.email ?? user?.email ?? '',
      phone: formatPhone(initialValue?.phone ?? user?.phone ?? ''),
      cpf: formatCpf(initialValue?.cpf ?? user?.cpf ?? ''),
    },
  });

  return (
    <View style={styles.form}>
      {!user ? (
        <AppText variant="small" color="textSecondary">
          Já tem conta?{' '}
          <Link href={{ pathname: '/entrar', params: { redirect: loginRedirect } }}>
            <AppText variant="small" style={styles.link}>
              Entrar
            </AppText>
          </Link>{' '}
          ou continue como visitante.
        </AppText>
      ) : null}
      <FormTextField
        control={control}
        name="name"
        label="Nome completo"
        isRequired
        autoComplete="name"
        testID="checkout-name"
      />
      <FormTextField
        control={control}
        name="email"
        label="E-mail"
        isRequired
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        testID="checkout-email"
      />
      <View style={styles.row}>
        <FormTextField
          control={control}
          name="phone"
          label="Telefone"
          isRequired
          keyboardType="phone-pad"
          formatValue={formatPhone}
          autoComplete="tel"
          testID="checkout-phone"
        />
        <FormTextField
          control={control}
          name="cpf"
          label="CPF"
          isRequired
          keyboardType="number-pad"
          inputMode="numeric"
          formatValue={formatCpf}
          helperText={channel === 'online' ? 'Necessário para emissão da nota fiscal.' : undefined}
          testID="checkout-cpf"
        />
      </View>
      <Button
        label="Continuar"
        onPress={() => void handleSubmit(onSubmit)()}
        testID="checkout-identification-next"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: spacing.lg },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  link: { textDecorationLine: 'underline' },
});
