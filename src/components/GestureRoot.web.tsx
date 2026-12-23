import { View, type ViewProps } from 'react-native';

/** Web dragging uses dnd-kit, so the gesture library is not downloaded there. */
export function GestureRoot(props: ViewProps) {
  return <View {...props} />;
}
