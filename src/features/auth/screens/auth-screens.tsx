import { zodResolver } from '@hookform/resolvers/zod';
import { Link, router, useLocalSearchParams } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { StyleSheet, View } from 'react-native';
import type { z } from 'zod';

import { getErrorMessage } from '@/core/errors/app-error';
import { useDependencies } from '@/core/providers/dependencies-context';
import { AppText } from '@/shared/components/app-text';
import { Button } from '@/shared/components/button';
import { FormTextField } from '@/shared/components/form-text-field';
import { Checkbox } from '@/shared/components/selection-controls';
import { toast } from '@/shared/components/toast';
import { colors, radius, spacing } from '@/shared/theme';
import { formatPhone } from '@/shared/utils/document';

import { AuthLayout } from '../components/auth-layout';
import { resolvePostLoginPath } from '../utils/redirect';
import {
  useLogin,
  usePasswordReset,
  usePasswordResetRequest,
  useRegister,
} from '../hooks/use-auth';
import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  type ForgotPasswordInput,
  type LoginInput,
  type RegisterInput,
  type ResetPasswordInput,
} from '../models/auth.schema';

function FormError({ error }: { error: unknown }) {
  if (!error) return null;
  return (
    <View style={styles.error} role="alert">
      <AppText variant="small" color="danger" testID="auth-error">
        {getErrorMessage(error)}
      </AppText>
    </View>
  );
}

function TextLink({ href, label }: { href: string; label: string }) {
  return (
    <Link href={href as '/entrar'}>
      <AppText variant="small" style={styles.link}>
        {label}
      </AppText>
    </Link>
  );
}

export function LoginScreen() {
  const { redirect } = useLocalSearchParams<{ redirect?: string }>();
  const { isMockMode, capabilities } = useDependencies();
  const login = useLogin();
  const { control, handleSubmit } = useForm<z.input<typeof loginSchema>, unknown, LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const submit = handleSubmit((values) =>
    login.mutate(values, {
      onSuccess: (session) =>
        router.replace(
          resolvePostLoginPath(redirect, session.user.role, capabilities) as '/minha-conta',
        ),
    }),
  );

  return (
    <AuthLayout title="Entrar" path="/entrar">
      {isMockMode ? (
        <View style={styles.notice}>
          <AppText variant="caption">
            Contas demonstrativas (senha Demo@1234): cliente@demo.puraforca.com.br,
            parceiro@demo.puraforca.com.br e admin@demo.puraforca.com.br.
          </AppText>
        </View>
      ) : null}
      <FormTextField
        control={control}
        name="email"
        label="E-mail"
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        testID="login-email"
      />
      <FormTextField
        control={control}
        name="password"
        label="Senha"
        secureTextEntry
        autoComplete="current-password"
        testID="login-password"
        onSubmitEditing={() => void submit()}
      />
      <FormError error={login.error} />
      <Button
        label="Entrar"
        fullWidth
        isLoading={login.isPending}
        onPress={() => void submit()}
        testID="login-submit"
      />
      <View style={styles.links}>
        <TextLink href="/recuperar-senha" label="Esqueci minha senha" />
        <TextLink href="/cadastro" label="Criar conta" />
      </View>
    </AuthLayout>
  );
}

export function RegisterScreen() {
  const register = useRegister();
  const { control, handleSubmit } = useForm<z.input<typeof registerSchema>, unknown, RegisterInput>(
    {
      resolver: zodResolver(registerSchema),
      defaultValues: {
        name: '',
        email: '',
        phone: '',
        password: '',
        passwordConfirmation: '',
        acceptsTerms: false,
        acceptsMarketing: false,
      },
    },
  );

  const submit = handleSubmit((values) =>
    register.mutate(values, {
      onSuccess: () => {
        toast.success('Conta criada com sucesso.');
        router.replace('/minha-conta');
      },
    }),
  );

  return (
    <AuthLayout title="Criar conta" path="/cadastro">
      <FormTextField control={control} name="name" label="Nome completo" autoComplete="name" />
      <FormTextField
        control={control}
        name="email"
        label="E-mail"
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
      />
      <FormTextField
        control={control}
        name="phone"
        label="Telefone"
        keyboardType="phone-pad"
        autoComplete="tel"
        formatValue={formatPhone}
      />
      <FormTextField
        control={control}
        name="password"
        label="Senha"
        secureTextEntry
        helperText="Mínimo de 8 caracteres, com letras e números."
        autoComplete="new-password"
      />
      <FormTextField
        control={control}
        name="passwordConfirmation"
        label="Confirmar senha"
        secureTextEntry
        autoComplete="new-password"
      />
      <Controller
        control={control}
        name="acceptsTerms"
        render={({ field, fieldState }) => (
          <View>
            <Checkbox
              label="Li e aceito os termos de uso e a política de privacidade."
              isSelected={field.value === true}
              onToggle={() => field.onChange(!field.value)}
            />
            {fieldState.error ? (
              <AppText variant="caption" color="danger" role="alert">
                {fieldState.error.message}
              </AppText>
            ) : null}
          </View>
        )}
      />
      <Controller
        control={control}
        name="acceptsMarketing"
        render={({ field }) => (
          <Checkbox
            label="Quero receber ofertas por e-mail."
            isSelected={field.value}
            onToggle={() => field.onChange(!field.value)}
          />
        )}
      />
      <FormError error={register.error} />
      <Button
        label="Criar conta"
        fullWidth
        isLoading={register.isPending}
        onPress={() => void submit()}
      />
      <TextLink href="/entrar" label="Já tenho conta" />
    </AuthLayout>
  );
}

export function ForgotPasswordScreen() {
  const request = usePasswordResetRequest();
  const { control, handleSubmit } = useForm<
    z.input<typeof forgotPasswordSchema>,
    unknown,
    ForgotPasswordInput
  >({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  });
  const submit = handleSubmit((values) => request.mutate(values));

  return (
    <AuthLayout
      title="Recuperar senha"
      description="Enviaremos as instruções para o e-mail cadastrado."
      path="/recuperar-senha"
    >
      <FormTextField
        control={control}
        name="email"
        label="E-mail"
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
      />
      <FormError error={request.error} />
      {request.isSuccess ? (
        <View style={styles.notice} accessibilityLiveRegion="polite">
          <AppText variant="small">
            Se o e-mail estiver cadastrado, você receberá as instruções em instantes.
          </AppText>
          {request.data.demoToken ? (
            <AppText variant="caption">
              Modo demonstrativo — código de redefinição: {request.data.demoToken}
            </AppText>
          ) : null}
        </View>
      ) : null}
      <Button
        label="Enviar instruções"
        fullWidth
        isLoading={request.isPending}
        onPress={() => void submit()}
      />
      <TextLink href="/redefinir-senha" label="Já tenho um código" />
    </AuthLayout>
  );
}

export function ResetPasswordScreen() {
  const { token } = useLocalSearchParams<{ token?: string }>();
  const reset = usePasswordReset();
  const { control, handleSubmit } = useForm<
    z.input<typeof resetPasswordSchema>,
    unknown,
    ResetPasswordInput
  >({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: {
      token: typeof token === 'string' ? token : '',
      password: '',
      passwordConfirmation: '',
    },
  });
  const submit = handleSubmit((values) =>
    reset.mutate(values, {
      onSuccess: () => {
        toast.success('Senha redefinida. Entre com a nova senha.');
        router.replace('/entrar');
      },
    }),
  );

  return (
    <AuthLayout title="Redefinir senha" path="/redefinir-senha">
      <FormTextField control={control} name="token" label="Código recebido" autoCapitalize="none" />
      <FormTextField
        control={control}
        name="password"
        label="Nova senha"
        secureTextEntry
        autoComplete="new-password"
      />
      <FormTextField
        control={control}
        name="passwordConfirmation"
        label="Confirmar nova senha"
        secureTextEntry
      />
      <FormError error={reset.error} />
      <Button
        label="Redefinir senha"
        fullWidth
        isLoading={reset.isPending}
        onPress={() => void submit()}
      />
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  error: { padding: spacing.md, borderRadius: radius.md, backgroundColor: colors.dangerSurface },
  notice: {
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.infoSurface,
    gap: spacing.xs,
  },
  links: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  link: { textDecorationLine: 'underline' },
});
