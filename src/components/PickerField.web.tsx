import { useId } from 'react';

import { usePalette } from '@/hooks/use-palette';
import { formatClock, parseClock } from '@/lib/clock';
import { TOUCH, font, radius, space, webFontStack } from '@/theme/tokens';

import type { DateFieldProps, TimeFieldProps } from './PickerField';
import { Txt } from './ui';

/** The browser's own date and time controls, which phones show as their native pickers. */
function PickerInput({ label, type, value, onText, error, disabled }: { label: string; type: 'date' | 'time'; value: string; onText: (text: string) => void; error?: string; disabled?: boolean }) {
  const id = useId();
  const { mode, colors } = usePalette();
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: space.xs, minWidth: 0 }}>
      <label htmlFor={id} style={{ color: colors.muted, font: `600 ${font.size.sm}px/21px ${webFontStack}` }}>
        {label}
      </label>
      <input
        id={id}
        type={type}
        // Uncontrolled between edits, so a half-typed date is not thrown away.
        key={value}
        defaultValue={value}
        disabled={disabled}
        aria-invalid={Boolean(error)}
        onChange={(event) => event.target.value && onText(event.target.value)}
        style={{
          boxSizing: 'border-box',
          width: '100%',
          minHeight: TOUCH + 2,
          padding: `0 ${space.md}px`,
          border: `1px solid ${error ? colors.danger : colors.field}`,
          borderRadius: radius.md,
          background: disabled ? colors.track : colors.card,
          color: colors.text,
          colorScheme: mode,
          font: `400 16px ${webFontStack}`,
        }}
      />
      {error ? (
        <Txt size="sm" color={colors.danger}>
          {error}
        </Txt>
      ) : null}
    </div>
  );
}

export function DateField({ label, value, onChange, error, disabled }: DateFieldProps) {
  return <PickerInput label={label} type="date" value={value} onText={onChange} error={error} disabled={disabled} />;
}

export function TimeField({ label, minutes, onChange, disabled }: TimeFieldProps) {
  return (
    <PickerInput
      label={label}
      type="time"
      value={minutes == null ? '' : formatClock(minutes)}
      onText={(text) => {
        const parsed = parseClock(text);
        if (parsed !== null) onChange(parsed);
      }}
      disabled={disabled}
    />
  );
}
