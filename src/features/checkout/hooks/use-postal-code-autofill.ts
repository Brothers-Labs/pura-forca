import { useEffect, useRef } from 'react';
import { useWatch, type Control, type UseFormGetValues, type UseFormSetValue } from 'react-hook-form';

import { getErrorMessage } from '@/core/errors/app-error';
import { useDependencies } from '@/core/providers/dependencies-context';
import { useAddressLookup } from '@/features/shipping/hooks/use-shipping';
import { brazilianStateSchema } from '@/shared/models/common.schema';
import { onlyDigits } from '@/shared/utils/document';

import type { ShippingAddressForm, ShippingAddressFormInput } from '../models/checkout.schema';

const POSTAL_CODE_LENGTH = 8;

interface PostalCodeAutofillOptions {
  readonly control: Control<ShippingAddressFormInput, unknown, ShippingAddressForm>;
  readonly getValues: UseFormGetValues<ShippingAddressFormInput>;
  readonly setValue: UseFormSetValue<ShippingAddressFormInput>;
}

export interface PostalCodeAutofill {
  /** Feedback for the postal code field; null when there is nothing to say. */
  readonly message: string | null;
  readonly isSearching: boolean;
  /** Looks the current postal code up again, e.g. after a failure. */
  retry(): void;
  /** Records a postal code whose address is already filled, so it is not looked up again. */
  markAsFilled(postalCode: string): void;
}

/**
 * Fills street, neighborhood, city and state as soon as the postal code has 8 digits, without
 * an extra click. A lookup that no longer matches the typed postal code is discarded. Without an
 * address lookup in the data source, the customer simply types the address.
 */
export function usePostalCodeAutofill({
  control,
  getValues,
  setValue,
}: PostalCodeAutofillOptions): PostalCodeAutofill {
  const { capabilities } = useDependencies();
  const lookup = useAddressLookup();
  const postalCode = onlyDigits(useWatch({ control, name: 'postalCode' }));
  const lastLookedUp = useRef<string | null>(
    postalCode.length === POSTAL_CODE_LENGTH ? postalCode : null,
  );
  const { mutate, reset } = lookup;

  const search = (digits: string) => {
    if (!capabilities.addressLookup) return;
    lastLookedUp.current = digits;
    mutate(digits, {
      onSuccess: (address) => {
        if (!address || onlyDigits(getValues('postalCode')) !== digits) return;
        const state = brazilianStateSchema.safeParse(address.state);
        const fill = { shouldValidate: true, shouldDirty: true } as const;
        setValue('street', address.street, fill);
        setValue('neighborhood', address.neighborhood, fill);
        setValue('city', address.city, fill);
        if (state.success) setValue('state', state.data, fill);
      },
    });
  };

  useEffect(() => {
    if (postalCode.length !== POSTAL_CODE_LENGTH) {
      reset();
      return;
    }
    if (postalCode === lastLookedUp.current) return;
    search(postalCode);
    // `search` only closes over stable form helpers; the postal code drives the lookup.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [postalCode, reset]);

  return {
    message: lookup.isPending
      ? 'Buscando endereço…'
      : lookup.isError
        ? getErrorMessage(lookup.error)
        : lookup.isSuccess
          ? lookup.data
            ? 'Endereço preenchido pelo CEP. Confira e informe o número.'
            : 'CEP não encontrado. Preencha o endereço.'
          : null,
    isSearching: lookup.isPending,
    retry: () => {
      if (postalCode.length === POSTAL_CODE_LENGTH) search(postalCode);
    },
    markAsFilled: (value) => {
      lastLookedUp.current = onlyDigits(value);
      reset();
    },
  };
}
