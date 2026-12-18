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
  whatsAppIdentificationFormSchema,
  type IdentificationForm,
  type WhatsAppIdentificationForm,
  type WhatsAppIdentificationFormInput,
} from '../models/checkout.schema';

interface CommonProps {
  /** Where the "Entrar" link brings the customer back to after signing in. */
  readonly loginRedirect?: string;
}

/**
 * Online checkout requires identification. WhatsApp visitors can continue with all fields blank.
 */
type IdentificationStepProps = CommonProps &
  (
    | {
        readonly channel?: 'online';
        readonly initialValue: IdentificationForm | null;
        readonly onSubmit: (value: IdentificationForm) => void;
      }
    | {
        readonly channel: 'whatsapp';
        readonly initialValue: WhatsAppIdentificationForm | null;
        readonly onSubmit: (value: WhatsAppIdentificationForm) => void;
      }
  );

export function IdentificationStep(props: IdentificationStepProps) {
  const { initialValue, loginRedirect = '/checkout' } = props;
  const isCpfRequired = props.channel !== 'whatsapp';
  const { user } = useSession();
  const { control, handleSubmit } = useForm<
    WhatsAppIdentificationFormInput,
    unknown,
    WhatsAppIdentificationForm
  >({
    resolver: zodResolver(
      isCpfRequired ? identificationFormSchema : whatsAppIdentificationFormSchema,
    ),
    defaultValues: {
      name: initialValue?.name ?? user?.name ?? '',
      email: initialValue?.email ?? user?.email ?? '',
      phone: formatPhone(initialValue?.phone ?? user?.phone ?? ''),
      cpf: formatCpf(initialValue?.cpf ?? user?.cpf ?? ''),
    },
  });

  const submit = (value: WhatsAppIdentificationForm) => {
    if (props.channel === 'whatsapp') props.onSubmit(value);
    // The resolver already required the CPF; parsing again narrows the type without a cast.
    else props.onSubmit(identificationFormSchema.parse(value));
  };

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
        label={isCpfRequired ? 'Nome completo' : 'Nome completo (opcional)'}
        isRequired={isCpfRequired}
        autoComplete="name"
        testID="checkout-name"
      />
      <FormTextField
        control={control}
        name="email"
        label={isCpfRequired ? 'E-mail' : 'E-mail (opcional)'}
        isRequired={isCpfRequired}
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        testID="checkout-email"
      />
      <View style={styles.row}>
        <FormTextField
          control={control}
          name="phone"
          label={isCpfRequired ? 'Telefone' : 'Telefone (opcional)'}
          isRequired={isCpfRequired}
          keyboardType="phone-pad"
          formatValue={formatPhone}
          autoComplete="tel"
          testID="checkout-phone"
        />
        <FormTextField
          control={control}
          name="cpf"
          label={isCpfRequired ? 'CPF' : 'CPF (opcional)'}
          isRequired={isCpfRequired}
          keyboardType="number-pad"
          inputMode="numeric"
          formatValue={formatCpf}
          helperText={isCpfRequired ? 'Necessário para emissão da nota fiscal.' : undefined}
          testID="checkout-cpf"
        />
      </View>
      <Button
        label="Continuar"
        onPress={() => void handleSubmit(submit)()}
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
