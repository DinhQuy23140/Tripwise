import { useState } from 'react';

import { formatClock, parseClock } from '@/lib/clock';

import { Field } from './ui';

/** Shows minutes since midnight as HH:MM and reports only complete, valid times. */
export function TimeField({ label, minutes, onChange }: { label: string; minutes: number | null; onChange: (minutes: number) => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <Field
      label={label}
      value={draft ?? (minutes == null ? '' : formatClock(minutes))}
      placeholder="08:00"
      maxLength={5}
      onChangeText={(text) => {
        setDraft(text);
        const parsed = parseClock(text);
        if (parsed !== null) onChange(parsed);
      }}
      onBlur={() => setDraft(null)}
    />
  );
}
