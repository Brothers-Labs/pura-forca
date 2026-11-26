import { Controller, type Control, type FieldPath, type FieldValues } from 'react-hook-form';

import { TextField, type TextFieldProps } from './text-field';

type FormTextFieldProps<TValues extends FieldValues> = Omit<
  TextFieldProps,
  'value' | 'onChangeText' | 'onBlur' | 'error'
> & {
  readonly control: Control<TValues>;
  readonly name: FieldPath<TValues>;
};

/** Binds the design-system TextField to React Hook Form, surfacing Zod messages. */
export function FormTextField<TValues extends FieldValues>({
  control,
  name,
  ...props
}: FormTextFieldProps<TValues>) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <TextField
          {...props}
          value={typeof field.value === 'string' ? field.value : ''}
          onChangeText={field.onChange}
          onBlur={field.onBlur}
          error={fieldState.error?.message ?? null}
        />
      )}
    />
  );
}
