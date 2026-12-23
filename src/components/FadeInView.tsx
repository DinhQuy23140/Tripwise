import type { StyleProp, ViewStyle } from 'react-native';
import Animated, { FadeInDown, Keyframe, LinearTransition, SlideInDown, SlideInRight, useReducedMotion } from 'react-native-reanimated';

export type FadeInProps = {
  children: React.ReactNode;
  /** Position in a list. Only the first few wait, so long lists never feel slow. */
  index?: number;
  from?: 'near' | 'bottom' | 'right' | 'shake';
  /** Slides to its new place when items around it are added, removed or moved. */
  moves?: boolean;
  style?: StyleProp<ViewStyle>;
};

const x = (translateX: number) => ({ transform: [{ translateX }] });
const SHAKE = new Keyframe({ 0: x(0), 20: x(-6), 40: x(6), 60: x(-4), 80: x(4), 100: x(0) });
const ENTER = { near: FadeInDown, bottom: SlideInDown, right: SlideInRight };

/** Short entrance for content that appears while the user is looking at the screen. */
export function FadeInView({ children, index = 0, from = 'near', moves = false, style }: FadeInProps) {
  const still = useReducedMotion();
  return (
    <Animated.View
      entering={still ? undefined : from === 'shake' ? SHAKE.duration(300) : ENTER[from].duration(220).delay(Math.min(index, 5) * 40)}
      layout={still || !moves ? undefined : LinearTransition.duration(220)}
      style={style}
    >
      {children}
    </Animated.View>
  );
}
