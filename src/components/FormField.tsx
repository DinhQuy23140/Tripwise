import { Controller, type Control, type FieldPath, type FieldValues } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import type { TextInputProps } from 'react-native';

import { Field } from './ui';

export function FormField<Values extends FieldValues, Output>({
  control,
  name,
  ...props
}: Omit<TextInputProps, 'value' | 'onChangeText'> & { control: Control<Values, unknown, Output>; name: FieldPath<Values>; label: string }) {
  const { t } = useTranslation();
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <Field
          {...props}
          value={String(field.value ?? '')}
          onChangeText={field.onChange}
          onBlur={field.onBlur}
          error={fieldState.error?.message ? t(fieldState.error.message) : undefined}
        />
      )}
    />
  );
}
