import { useRef, useState } from 'react';
import { View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { LinearTransition, useAnimatedStyle, useReducedMotion, useSharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { usePalette } from '@/hooks/use-palette';
import { dropIndex } from '@/lib/dropIndex';
import type { Stop } from '@/lib/types';
import { radius } from '@/theme/tokens';

export type StopListProps = { stops: Stop[]; renderStop: (stop: Stop, index: number) => React.ReactNode; canEdit: boolean; onReorder: (from: number, to: number) => void };

function Row({ index, canEdit, onHeight, onDrop, children }: { index: number; canEdit: boolean; onHeight: (height: number) => void; onDrop: (index: number, offset: number) => void; children: React.ReactNode }) {
  const { colors } = usePalette();
  const still = useReducedMotion();
  const [dragging, setDragging] = useState(false);
  const offset = useSharedValue(0);
  // A short hold starts the drag, so a normal swipe still scrolls the page.
  const pan = Gesture.Pan()
    .enabled(canEdit)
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
  return (
    <Animated.View layout={still ? undefined : LinearTransition.duration(220)} style={{ zIndex: dragging ? 1 : 0 }} onLayout={(event) => onHeight(event.nativeEvent.layout.height)}>
      <GestureDetector gesture={pan}>
        <Animated.View style={[{ borderRadius: radius.md, backgroundColor: dragging ? colors.soft : undefined }, moving]}>{children}</Animated.View>
      </GestureDetector>
    </Animated.View>
  );
}

export function StopList({ stops, renderStop, canEdit, onReorder }: StopListProps) {
  const heights = useRef(new Map<string, number>());
  function onDrop(index: number, offset: number) {
    const to = dropIndex(stops.map((stop) => heights.current.get(stop.id) ?? 88), index, offset);
    if (to !== index) onReorder(index, to);
  }
  return (
    <View>
      {stops.map((stop, index) => (
        <Row key={stop.id} index={index} canEdit={canEdit} onHeight={(height) => heights.current.set(stop.id, height)} onDrop={onDrop}>
          {renderStop(stop, index)}
        </Row>
      ))}
    </View>
  );
}
