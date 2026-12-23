import { Controller, type Control, type FieldPath, type FieldValues } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import { DateField } from './PickerField';
import { Field, MoneyField, type FieldProps } from './ui';

export function FormField<Values extends FieldValues, Output>({
  control,
  name,
  kind = 'text',
  ...props
}: Omit<FieldProps, 'value' | 'onChangeText'> & { control: Control<Values, unknown, Output>; name: FieldPath<Values>; kind?: 'text' | 'date' | 'money' }) {
  const { t } = useTranslation();
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => {
        const value = String(field.value ?? '');
        const error = fieldState.error?.message ? t(fieldState.error.message) : undefined;
        if (kind === 'date') return <DateField label={props.label} value={value} onChange={field.onChange} error={error} />;
        const Input = kind === 'money' ? MoneyField : Field;
        return <Input {...props} value={value} onChangeText={field.onChange} onBlur={field.onBlur} error={error} />;
      }}
    />
  );
}
