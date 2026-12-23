import Animated, { FadeInDown, useReducedMotion } from 'react-native-reanimated';

/** Short entrance for cards and warnings that appear while the user is looking at the screen. */
export function FadeInView({ children }: { children: React.ReactNode }) {
  const still = useReducedMotion();
  return <Animated.View entering={still ? undefined : FadeInDown.duration(200)}>{children}</Animated.View>;
}
