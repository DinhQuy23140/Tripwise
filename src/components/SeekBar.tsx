import { useState } from 'react';
import { View, type GestureResponderEvent } from 'react-native';

import { usePalette } from '@/hooks/use-palette';
import { TOUCH } from '@/theme/tokens';

const STEP = 0.05;

export function SeekBar({ label, value, text, onChange }: { label: string; value: number; text: string; onChange: (value: number) => void }) {
  const { colors } = usePalette();
  const [width, setWidth] = useState(0);
  const clamp = (next: number) => Math.max(0, Math.min(1, next));
  const seek = (event: GestureResponderEvent) => {
    if (width > 0) onChange(clamp(event.nativeEvent.locationX / width));
  };
  return (
    <View
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(value * 100), text }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(event) => onChange(clamp(value + (event.nativeEvent.actionName === 'increment' ? STEP : -STEP)))}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      onStartShouldSetResponder={() => true}
      onMoveShouldSetResponder={() => true}
      onResponderTerminationRequest={() => false}
      onResponderGrant={seek}
      onResponderMove={seek}
      style={{ height: TOUCH, justifyContent: 'center' }}
    >
      {/* Touches must reach the bar itself, because locationX is relative to the touched view. */}
      <View style={{ pointerEvents: 'none', height: 8, borderRadius: 4, backgroundColor: colors.track }}>
        <View style={{ width: `${value * 100}%`, height: 8, borderRadius: 4, backgroundColor: colors.accent }} />
      </View>
      <View style={{ pointerEvents: 'none', position: 'absolute', left: Math.max(0, value * width - 10), width: 20, height: 20, borderRadius: 10, backgroundColor: colors.accent, borderWidth: 2, borderColor: colors.card }} />
    </View>
  );
}
