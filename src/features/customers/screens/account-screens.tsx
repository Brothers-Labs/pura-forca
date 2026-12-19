import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm } from 'react-hook-form';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import type { z } from 'zod';

import { getErrorMessage } from '@/core/errors/app-error';
import { useChangePassword } from '@/features/auth/hooks/use-auth';
import { changePasswordSchema, type ChangePasswordInput } from '@/features/auth/models/auth.schema';
import { AppText } from '@/shared/components/app-text';
import { Badge } from '@/shared/components/badge';
import { Button } from '@/shared/components/button';
import { FormTextField } from '@/shared/components/form-text-field';
import { ConfirmDialog } from '@/shared/components/modal-dialog';
import { Checkbox } from '@/shared/components/selection-controls';
import {
  EmptyState,
  ErrorState,
  FormSkeleton,
  ListSkeleton,
} from '@/shared/components/state-views';
import { Surface } from '@/shared/components/surface';
import { toast } from '@/shared/components/toast';
import { spacing } from '@/shared/theme';
import { formatCpf, formatPhone, formatPostalCode } from '@/shared/utils/document';

import { AccountShell } from '../components/account-shell';
import {
  useAddresses,
  useDeleteAddress,
  useProfile,
  useSaveAddress,
  useUpdateProfile,
} from '../hooks/use-customer';
import {
  addressInputSchema,
  customerProfileUpdateSchema,
  type Address,
  type AddressInput,
  type Customer,
  type CustomerProfileUpdate,
} from '../models/customer.schema';

function ProfileForm({ customer }: { customer: Customer }) {
  const update = useUpdateProfile();
  const { control, handleSubmit } = useForm<
    z.input<typeof customerProfileUpdateSchema>,
    unknown,
    CustomerProfileUpdate
  >({
    resolver: zodResolver(customerProfileUpdateSchema),
    defaultValues: {
      name: customer.name,
      phone: formatPhone(customer.phone ?? ''),
      cpf: customer.cpf ? formatCpf(customer.cpf) : null,
      communicationPreferences: customer.communicationPreferences,
    },
  });
  const submit = handleSubmit((values) =>
    update.mutate(values, { onSuccess: () => toast.success('Dados atualizados.') }),
  );

  return (
    <Surface title="Dados pessoais">
      <AppText variant="small" color="textSecondary">
        E-mail: {customer.email}
      </AppText>
      <FormTextField control={control} name="name" label="Nome completo" />
      <View style={styles.row}>
        <FormTextField
          control={control}
          name="phone"
          label="Telefone"
          formatValue={formatPhone}
          keyboardType="phone-pad"
        />
        <FormTextField
          control={control}
          name="cpf"
          label="CPF"
          formatValue={formatCpf}
          keyboardType="number-pad"
        />
      </View>
      <AppText variant="label">Preferências de comunicação</AppText>
      <Controller
        control={control}
        name="communicationPreferences"
        render={({ field }) => (
          <View>
            <Checkbox
              label="Receber ofertas por e-mail"
              isSelected={field.value.email}
              onToggle={() => field.onChange({ ...field.value, email: !field.value.email })}
            />
            <Checkbox
              label="Receber avisos por WhatsApp"
              isSelected={field.value.whatsapp}
              onToggle={() => field.onChange({ ...field.value, whatsapp: !field.value.whatsapp })}
            />
          </View>
        )}
      />
      {update.isError ? (
        <AppText color="danger" role="alert">
          {getErrorMessage(update.error)}
        </AppText>
      ) : null}
      <Button label="Salvar" isLoading={update.isPending} onPress={() => void submit()} />
    </Surface>
  );
}

export function ProfileScreen() {
  const { data, isPending, isError, error, refetch } = useProfile();
  return (
    <AccountShell title="Minha conta" path="/minha-conta">
      {isPending ? <FormSkeleton /> : null}
      {isError ? <ErrorState error={error} onRetry={() => void refetch()} /> : null}
      {data ? <ProfileForm customer={data} /> : null}
    </AccountShell>
  );
}

const emptyAddress: z.input<typeof addressInputSchema> = {
  label: 'Casa',
  recipientName: '',
  postalCode: '',
  street: '',
  number: '',
  complement: null,
  neighborhood: '',
  city: '',
  state: 'SP',
  isDefault: false,
};

function AddressForm({ address, onDone }: { address: Address | null; onDone: () => void }) {
  const save = useSaveAddress();
  const { control, handleSubmit } = useForm<
    z.input<typeof addressInputSchema>,
    unknown,
    AddressInput
  >({
    resolver: zodResolver(addressInputSchema),
    defaultValues: address ? { ...address, postalCode: address.postalCode } : emptyAddress,
  });
  const submit = handleSubmit((values) =>
    save.mutate(
      {
        addressId: address?.id ?? null,
        input: { ...values, postalCode: values.postalCode.replace(/\D/g, '') },
      },
      {
        onSuccess: () => {
          toast.success('Endereço salvo.');
          onDone();
        },
      },
    ),
  );
  return (
    <Surface title={address ? 'Editar endereço' : 'Novo endereço'}>
      <View style={styles.row}>
        <FormTextField control={control} name="label" label="Identificação" />
        <FormTextField control={control} name="recipientName" label="Destinatário" />
      </View>
      <View style={styles.row}>
        <FormTextField
          control={control}
          name="postalCode"
          label="CEP"
          formatValue={(value) => formatPostalCode(value).replace('-', '')}
          keyboardType="number-pad"
          maxLength={8}
        />
        <FormTextField control={control} name="street" label="Logradouro" />
      </View>
      <View style={styles.row}>
        <FormTextField control={control} name="number" label="Número" />
        <FormTextField control={control} name="complement" label="Complemento" />
        <FormTextField control={control} name="neighborhood" label="Bairro" />
      </View>
      <View style={styles.row}>
        <FormTextField control={control} name="city" label="Cidade" />
        <FormTextField
          control={control}
          name="state"
          label="UF"
          autoCapitalize="characters"
          maxLength={2}
        />
      </View>
      <Controller
        control={control}
        name="isDefault"
        render={({ field }) => (
          <Checkbox
            label="Endereço padrão"
            isSelected={field.value}
            onToggle={() => field.onChange(!field.value)}
          />
        )}
      />
      {save.isError ? (
        <AppText color="danger" role="alert">
          {getErrorMessage(save.error)}
        </AppText>
      ) : null}
      <View style={styles.actions}>
        <Button label="Cancelar" variant="ghost" onPress={onDone} />
        <Button label="Salvar endereço" isLoading={save.isPending} onPress={() => void submit()} />
      </View>
    </Surface>
  );
}

export function AddressesScreen() {
  const { data, isPending, isError, error, refetch } = useAddresses();
  const remove = useDeleteAddress();
  const [editing, setEditing] = useState<Address | 'new' | null>(null);
  const [pendingRemoval, setPendingRemoval] = useState<Address | null>(null);

  return (
    <AccountShell title="Endereços" path="/minha-conta/enderecos">
      {editing ? (
        <AddressForm address={editing === 'new' ? null : editing} onDone={() => setEditing(null)} />
      ) : (
        <Button label="Adicionar endereço" onPress={() => setEditing('new')} />
      )}
      {isPending ? <ListSkeleton rows={2} /> : null}
      {isError ? <ErrorState error={error} onRetry={() => void refetch()} /> : null}
      {data?.length === 0 ? <EmptyState title="Nenhum endereço cadastrado" /> : null}
      {data?.map((address) => (
        <Surface key={address.id}>
          <View style={styles.addressHeader}>
            <AppText variant="bodyStrong">{address.label}</AppText>
            {address.isDefault ? <Badge label="Padrão" tone="dark" /> : null}
          </View>
          <AppText variant="small">
            {address.street}, {address.number}
            {address.complement ? ` - ${address.complement}` : ''} · {address.neighborhood} ·{' '}
            {address.city}/{address.state} · CEP {formatPostalCode(address.postalCode)}
          </AppText>
          <View style={styles.actions}>
            <Button
              label="Editar"
              size="sm"
              variant="secondary"
              onPress={() => setEditing(address)}
            />
            <Button
              label="Excluir"
              size="sm"
              variant="danger"
              onPress={() => setPendingRemoval(address)}
            />
          </View>
        </Surface>
      ))}
      <ConfirmDialog
        isVisible={pendingRemoval !== null}
        title="Excluir endereço"
        message={`Deseja excluir o endereço "${pendingRemoval?.label ?? ''}"?`}
        confirmLabel="Excluir"
        isDestructive
        isLoading={remove.isPending}
        onCancel={() => setPendingRemoval(null)}
        onConfirm={() =>
          pendingRemoval &&
          remove.mutate(pendingRemoval.id, {
            onSuccess: () => {
              setPendingRemoval(null);
              toast.success('Endereço excluído.');
            },
          })
        }
      />
    </AccountShell>
  );
}

export function SecurityScreen() {
  const change = useChangePassword();
  const { control, handleSubmit, reset } = useForm<
    z.input<typeof changePasswordSchema>,
    unknown,
    ChangePasswordInput
  >({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { currentPassword: '', password: '', passwordConfirmation: '' },
  });
  const submit = handleSubmit((values) =>
    change.mutate(values, {
      onSuccess: () => {
        reset();
        toast.success('Senha alterada.');
      },
    }),
  );
  return (
    <AccountShell title="Segurança" path="/minha-conta/seguranca">
      <Surface title="Alterar senha">
        <FormTextField
          control={control}
          name="currentPassword"
          label="Senha atual"
          secureTextEntry
        />
        <FormTextField control={control} name="password" label="Nova senha" secureTextEntry />
        <FormTextField
          control={control}
          name="passwordConfirmation"
          label="Confirmar nova senha"
          secureTextEntry
        />
        {change.isError ? (
          <AppText color="danger" role="alert">
            {getErrorMessage(change.error)}
          </AppText>
        ) : null}
        <Button label="Alterar senha" isLoading={change.isPending} onPress={() => void submit()} />
      </Surface>
    </AccountShell>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  actions: { flexDirection: 'row', gap: spacing.sm, flexWrap: 'wrap' },
  addressHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
});
