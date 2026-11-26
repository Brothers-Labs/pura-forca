import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { StyleSheet, View } from 'react-native';

import { useAddresses } from '@/features/customers/hooks/use-customer';
import type { Address } from '@/features/customers/models/customer.schema';
import { useAddressLookup } from '@/features/shipping/hooks/use-shipping';
import { AppText } from '@/shared/components/app-text';
import { Button } from '@/shared/components/button';
import { FormTextField } from '@/shared/components/form-text-field';
import { RadioOption } from '@/shared/components/selection-controls';
import { spacing } from '@/shared/theme';
import { formatPostalCode, isValidPostalCode } from '@/shared/utils/document';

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

export function AddressStep({
  initialValue,
  recipientName,
  onSubmit,
}: {
  initialValue: ShippingAddressForm | null;
  recipientName: string;
  onSubmit: (value: ShippingAddressForm) => void;
}) {
  const { data: savedAddresses } = useAddresses();
  const lookup = useAddressLookup();
  const { control, handleSubmit, reset, getValues, setValue } = useForm<
    ShippingAddressFormInput,
    unknown,
    ShippingAddressForm
  >({
    resolver: zodResolver(shippingAddressFormSchema),
    defaultValues: toFormValues(initialValue, recipientName),
  });

  const fillFromPostalCode = () => {
    const postalCode = getValues('postalCode');
    if (!isValidPostalCode(postalCode)) return;
    lookup.mutate(postalCode, {
      onSuccess: (result) => {
        if (!result) return;
        setValue('street', result.street);
        setValue('neighborhood', result.neighborhood);
        setValue('city', result.city);
        setValue('state', result.state as ShippingAddressForm['state']);
      },
    });
  };

  return (
    <View style={styles.form}>
      {savedAddresses && savedAddresses.length > 0 ? (
        <View style={styles.saved} role="radiogroup" aria-label="Endereços cadastrados">
          <AppText variant="label">Endereços cadastrados</AppText>
          {savedAddresses.map((address) => (
            <RadioOption
              key={address.id}
              label={address.label}
              isSelected={
                getValues('postalCode').replace(/\D/g, '') === address.postalCode &&
                getValues('number') === address.number
              }
              description={
                <AppText variant="caption" color="textSecondary">
                  {address.street}, {address.number} · {address.city}/{address.state}
                </AppText>
              }
              onToggle={() => reset(toFormValues(address, recipientName))}
            />
          ))}
        </View>
      ) : null}
      <FormTextField
        control={control}
        name="recipientName"
        label="Destinatário"
        isRequired
        testID="address-recipient"
      />
      <View style={styles.row}>
        <FormTextField
          control={control}
          name="postalCode"
          label="CEP"
          isRequired
          keyboardType="number-pad"
          formatValue={formatPostalCode}
          maxLength={9}
          onEndEditing={fillFromPostalCode}
          helperText={lookup.isPending ? 'Buscando endereço…' : undefined}
          testID="address-postal-code"
        />
        <Button
          label="Buscar CEP"
          variant="secondary"
          size="sm"
          onPress={fillFromPostalCode}
          isLoading={lookup.isPending}
        />
      </View>
      <FormTextField
        control={control}
        name="street"
        label="Logradouro"
        isRequired
        testID="address-street"
      />
      <View style={styles.row}>
        <FormTextField
          control={control}
          name="number"
          label="Número"
          isRequired
          testID="address-number"
        />
        <FormTextField control={control} name="complement" label="Complemento" />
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
      <Button
        label="Continuar"
        onPress={() => void handleSubmit(onSubmit)()}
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
