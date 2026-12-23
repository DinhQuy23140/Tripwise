import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, Text, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { usePalette } from '@/hooks/use-palette';
import { dropIndex } from '@/lib/dropIndex';
import type { Stop } from '@/lib/types';

const GAP = 8;

type RowProps = {
  stop: Stop;
  label: string;
  index: number;
  count: number;
  onHeight: (id: string, height: number) => void;
  onDrop: (index: number, offset: number) => void;
  onReorder: (from: number, to: number) => void;
};

function Row({ stop, label, index, count, onHeight, onDrop, onReorder }: RowProps) {
  const { t } = useTranslation();
  const { colors } = usePalette();
  const [dragging, setDragging] = useState(false);
  const offset = useSharedValue(0);
  // A short hold starts the drag, so a normal swipe still scrolls the page.
  const pan = Gesture.Pan()
    .activateAfterLongPress(250)
    .onStart(() => {
      scheduleOnRN(setDragging, true);
    })
    .onUpdate((event) => {
      offset.value = event.translationY;
    })
    .onEnd((event) => {
      scheduleOnRN(onDrop, index, event.translationY);
    })
    .onFinalize(() => {
      offset.value = 0;
      scheduleOnRN(setDragging, false);
    });
  const moving = useAnimatedStyle(() => ({ transform: [{ translateY: offset.value }] }));
  const move = (to: number, name: string, symbol: string) => {
    const disabled = to < 0 || to >= count;
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${name}: ${stop.name}`}
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={() => onReorder(index, to)}
        style={{ width: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center', opacity: disabled ? 0.35 : 1 }}
      >
        <Text style={{ color: colors.textPrimary, fontSize: 18 }}>{symbol}</Text>
      </Pressable>
    );
  };
  return (
    <GestureDetector gesture={pan}>
      <Animated.View
        onLayout={(event) => onHeight(stop.id, event.nativeEvent.layout.height)}
        style={[
          {
            flexDirection: 'row',
            alignItems: 'center',
            borderWidth: 1,
            borderColor: dragging ? colors.primary : colors.border,
            backgroundColor: dragging ? colors.selectedBackground : colors.surface,
            borderRadius: 12,
            paddingLeft: 12,
            zIndex: dragging ? 1 : 0,
            elevation: dragging ? 4 : 0,
          },
          moving,
        ]}
      >
        <Text style={{ color: colors[stop.kind], fontWeight: '700', flex: 1, paddingVertical: 12 }}>
          {label} · {stop.name}
        </Text>
        {move(index - 1, t('trip.moveUp'), '\u2191')}
        {move(index + 1, t('trip.moveDown'), '\u2193')}
      </Animated.View>
    </GestureDetector>
  );
}

export function StopList({
  stops,
  labels,
  onReorder,
}: {
  stops: Stop[];
  labels: Record<Stop['kind'], string>;
  onReorder: (from: number, to: number) => void;
}) {
  const heights = useRef(new Map<string, number>());
  function onDrop(index: number, offset: number) {
    const sizes = stops.map((stop) => (heights.current.get(stop.id) ?? 50) + GAP);
    const to = dropIndex(sizes, index, offset);
    if (to !== index) onReorder(index, to);
  }
  return (
    <View style={{ gap: GAP }}>
      {stops.map((stop, index) => (
        <Row
          key={stop.id}
          stop={stop}
          label={labels[stop.kind]}
          index={index}
          count={stops.length}
          onHeight={(id, height) => heights.current.set(id, height)}
          onDrop={onDrop}
          onReorder={onReorder}
        />
      ))}
    </View>
  );
}
