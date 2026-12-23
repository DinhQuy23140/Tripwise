import { View } from 'react-native';

/** Web uses dnd-kit and the browser's own keyboard handling, so neither native library is downloaded there. */
export function GestureRoot({ children }: { children: React.ReactNode }) {
  return <View style={{ flex: 1, minHeight: 0 }}>{children}</View>;
}
