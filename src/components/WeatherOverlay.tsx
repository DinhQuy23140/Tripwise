import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { Easing, cancelAnimation, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

import { usePalette } from '@/hooks/use-palette';

const DROPS = Array.from({ length: 24 }, (_, index) => ({ left: (index * 37) % 100, top: (index * 61) % 100 }));

/** Decoration over the simulation map. It never blocks touches and stays still with reduced motion. */
export function RainOverlay({ height }: { height: number }) {
  const { colors } = usePalette();
  const still = useReducedMotion();
  const fall = useSharedValue(0);
  useEffect(() => {
    if (!still) fall.value = withRepeat(withTiming(1, { duration: 900, easing: Easing.linear }), -1);
    return () => cancelAnimation(fall);
  }, [fall, still]);
  const moving = useAnimatedStyle(() => ({ transform: [{ translateY: fall.value * height }] }));
  return (
    <View pointerEvents="none" style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, overflow: 'hidden' }}>
      <Animated.View style={[{ position: 'absolute', top: -height, right: 0, left: 0, height: height * 2 }, moving]}>
        {[0, height].flatMap((offset) =>
          DROPS.map((drop) => (
            <View
              key={`${offset}-${drop.left}-${drop.top}`}
              style={{ position: 'absolute', left: `${drop.left}%`, top: offset + (drop.top / 100) * height, width: 2, height: 14, borderRadius: 1, opacity: 0.6, backgroundColor: colors.accent, transform: [{ rotate: '12deg' }] }}
            />
          )),
        )}
      </Animated.View>
    </View>
  );
}
