import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { Platform, Pressable, View } from 'react-native';

import { usePalette } from '@/hooks/use-palette';
import { formatClock } from '@/lib/clock';
import { formatDate } from '@/lib/format';
import { isIsoDate, localIsoDate } from '@/lib/tripDates';
import { useAppStore } from '@/store/app-store';
import { TOUCH, radius, space } from '@/theme/tokens';

import { Icon, type IconName } from './Icon';
import { Txt, pressStyle } from './ui';

export type DateFieldProps = { label: string; value: string; onChange: (iso: string) => void; error?: string; disabled?: boolean };
export type TimeFieldProps = { label: string; minutes: number | null; onChange: (minutes: number) => void; disabled?: boolean };

/** Android opens its own dialog; iOS shows its compact picker in the field. */
function PickerField({ label, mode, icon, value, text, onPick, error, disabled }: { label: string; mode: 'date' | 'time'; icon: IconName; value: Date; text: string; onPick: (date: Date) => void; error?: string; disabled?: boolean }) {
  const { colors, mode: theme } = usePalette();
  const box = { flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: TOUCH + 2, borderWidth: 1, borderColor: error ? colors.danger : colors.field, borderRadius: radius.md, paddingHorizontal: space.md, backgroundColor: disabled ? colors.track : colors.card } as const;
  return (
    <View style={{ gap: space.xs }}>
      <Txt size="sm" weight="600" color={colors.muted}>
        {label}
      </Txt>
      {Platform.OS === 'ios' && !disabled ? (
        <View style={box}>
          <Icon name={icon} size={20} color={colors.muted} />
          <DateTimePicker accessibilityLabel={label} value={value} mode={mode} display="compact" accentColor={colors.accent} themeVariant={theme} onValueChange={(_event, date) => onPick(date)} />
        </View>
      ) : (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${label}: ${text}`}
          disabled={disabled}
          onPress={() => DateTimePickerAndroid.open({ value, mode, is24Hour: true, onValueChange: (_event, date) => onPick(date) })}
          style={({ pressed }) => [box, pressStyle(pressed)]}
        >
          <Icon name={icon} size={20} color={colors.muted} />
          <Txt style={{ flex: 1 }}>{text}</Txt>
        </Pressable>
      )}
      {error ? (
        <Txt size="sm" color={colors.danger}>
          {error}
        </Txt>
      ) : null}
    </View>
  );
}

export function DateField({ label, value, onChange, error, disabled }: DateFieldProps) {
  const locale = useAppStore((state) => state.locale);
  const [year, month, day] = (isIsoDate(value) ? value : localIsoDate()).split('-').map(Number);
  return <PickerField label={label} mode="date" icon="calendar-outline" value={new Date(year, month - 1, day)} text={formatDate(value, locale, 'long') || '–'} onPick={(date) => onChange(localIsoDate(date))} error={error} disabled={disabled} />;
}

export function TimeField({ label, minutes, onChange, disabled }: TimeFieldProps) {
  const at = minutes ?? 8 * 60;
  return <PickerField label={label} mode="time" icon="time-outline" value={new Date(2026, 0, 1, Math.floor(at / 60) % 24, at % 60)} text={minutes == null ? '–' : formatClock(minutes)} onPick={(date) => onChange(date.getHours() * 60 + date.getMinutes())} disabled={disabled} />;
}
