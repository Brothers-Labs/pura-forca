import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useRef, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { StyleSheet, View } from 'react-native';

import { getErrorMessage } from '@/core/errors/app-error';
import { useSession } from '@/features/auth/hooks/use-auth';
import { useAddresses, useSaveAddress } from '@/features/customers/hooks/use-customer';
import type { Address, AddressInput } from '@/features/customers/models/customer.schema';
import { AppText } from '@/shared/components/app-text';
import { Button } from '@/shared/components/button';
import { FormTextField } from '@/shared/components/form-text-field';
import { Checkbox, RadioOption } from '@/shared/components/selection-controls';
import { toast } from '@/shared/components/toast';
import { spacing } from '@/shared/theme';
import { formatPostalCode, onlyDigits } from '@/shared/utils/document';

import { usePostalCodeAutofill } from '../hooks/use-postal-code-autofill';
import {
  shippingAddressFormSchema,
  type ShippingAddressForm,
  type ShippingAddressFormInput,
} from '../models/checkout.schema';

function toFormValues(
  address: ShippingAddressForm | Address | null,
  fallbackName: string,
): ShippingAddressFormInput {
  return {
    recipientName: address?.recipientName ?? fallbackName,
    postalCode: formatPostalCode(address?.postalCode ?? ''),
    street: address?.street ?? '',
    number: address?.number ?? '',
    complement: address?.complement ?? '',
    neighborhood: address?.neighborhood ?? '',
    city: address?.city ?? '',
    state: address?.state ?? 'SP',
  };
}

function toAddressInput(address: ShippingAddressForm, isDefault: boolean): AddressInput {
  return { ...address, label: `Entrega – ${address.neighborhood}`, isDefault };
}

function isSameAddress(address: Address, postalCode: string, number: string): boolean {
  return address.postalCode === onlyDigits(postalCode) && address.number === number.trim();
}

export function AddressStep({
  initialValue,
  recipientName,
  onSubmit,
}: {
  initialValue: ShippingAddressForm | null;
  recipientName: string;
  onSubmit: (value: ShippingAddressForm) => void;
}) {
  const { isAuthenticated } = useSession();
  const { data: savedAddresses = [] } = useAddresses();
  const saveAddress = useSaveAddress();
  const [shouldSaveAddress, setShouldSaveAddress] = useState(true);
  const hasAppliedDefault = useRef(initialValue !== null);
  const {
    control,
    handleSubmit,
    reset,
    getValues,
    setValue,
    formState: { isDirty, isSubmitting },
  } = useForm<ShippingAddressFormInput, unknown, ShippingAddressForm>({
    resolver: zodResolver(shippingAddressFormSchema),
    defaultValues: toFormValues(initialValue, recipientName),
  });
  const autofill = usePostalCodeAutofill({ control, getValues, setValue });
  const [postalCode, number] = useWatch({ control, name: ['postalCode', 'number'] });
  const matchingAddress =
    savedAddresses.find((address) => isSameAddress(address, postalCode, number)) ?? null;
  const canSaveAddress = isAuthenticated && matchingAddress === null;

  const applySavedAddress = (address: Address) => {
    autofill.markAsFilled(address.postalCode);
    reset(toFormValues(address, recipientName));
  };

  // A returning customer starts from the default address instead of a blank form.
  const defaultAddress = savedAddresses.find((address) => address.isDefault) ?? savedAddresses[0];
  useEffect(() => {
    if (hasAppliedDefault.current || !defaultAddress || isDirty) return;
    hasAppliedDefault.current = true;
    applySavedAddress(defaultAddress);
    // Runs once, when the saved addresses arrive for a form the customer has not touched.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [defaultAddress, isDirty]);

  const submit = handleSubmit(async (value) => {
    if (canSaveAddress && shouldSaveAddress) {
      try {
        await saveAddress.mutateAsync({
          addressId: null,
          input: toAddressInput(value, savedAddresses.length === 0),
        });
        toast.success('Endereço salvo na sua conta.');
      } catch (error) {
        // Saving is a convenience: the purchase continues, but the customer is told.
        toast.error(`O endereço não foi salvo na sua conta. ${getErrorMessage(error)}`);
      }
    }
    onSubmit(value);
  });

  return (
    <View style={styles.form}>
      {savedAddresses.length > 0 ? (
        <View style={styles.saved} role="radiogroup" aria-label="Endereços cadastrados">
          <AppText variant="label">Endereços cadastrados</AppText>
          {savedAddresses.map((address) => (
            <RadioOption
              key={address.id}
              label={address.label}
              isSelected={address.id === matchingAddress?.id}
              description={
                <AppText variant="caption" color="textSecondary">
                  {address.street}, {address.number} · {address.city}/{address.state}
                </AppText>
              }
              onToggle={() => applySavedAddress(address)}
            />
          ))}
        </View>
      ) : null}
      <FormTextField
        control={control}
        name="recipientName"
        label="Destinatário"
        isRequired
        autoComplete="name"
        testID="address-recipient"
      />
      <View style={styles.row}>
        <FormTextField
          control={control}
          name="postalCode"
          label="CEP"
          isRequired
          keyboardType="number-pad"
          inputMode="numeric"
          autoComplete="postal-code"
          formatValue={formatPostalCode}
          maxLength={9}
          helperText={autofill.message ?? undefined}
          testID="address-postal-code"
        />
        <Button
          label="Buscar CEP"
          variant="secondary"
          size="sm"
          onPress={autofill.retry}
          isLoading={autofill.isSearching}
        />
      </View>
      <FormTextField
        control={control}
        name="street"
        label="Logradouro"
        isRequired
        autoComplete="address-line1"
        testID="address-street"
      />
      <View style={styles.row}>
        <FormTextField
          control={control}
          name="number"
          label="Número"
          isRequired
          inputMode="numeric"
          testID="address-number"
        />
        <FormTextField
          control={control}
          name="complement"
          label="Complemento"
          autoComplete="address-line2"
        />
      </View>
      <FormTextField
        control={control}
        name="neighborhood"
        label="Bairro"
        isRequired
        testID="address-neighborhood"
      />
      <View style={styles.row}>
        <FormTextField
          control={control}
          name="city"
          label="Cidade"
          isRequired
          testID="address-city"
        />
        <FormTextField
          control={control}
          name="state"
          label="UF"
          isRequired
          autoCapitalize="characters"
          maxLength={2}
          testID="address-state"
        />
      </View>
      {canSaveAddress ? (
        <Checkbox
          label="Salvar este endereço na minha conta"
          isSelected={shouldSaveAddress}
          onToggle={() => setShouldSaveAddress((current) => !current)}
          testID="address-save"
        />
      ) : null}
      <Button
        label="Continuar"
        onPress={() => void submit()}
        isLoading={isSubmitting}
        disabled={isSubmitting}
        testID="checkout-address-next"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: spacing.lg },
  saved: { gap: spacing.sm },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md, alignItems: 'flex-end' },
});
