import { Children } from 'react';
import { View } from 'react-native';

import { space } from '@/theme/tokens';

/** Fields side by side that drop under each other when there is no room or the text is large. */
export function FieldRow({ children, min = 140 }: { children: React.ReactNode; min?: number }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.md }}>
      {Children.map(children, (child) => (child ? <View style={{ flexGrow: 1, flexBasis: min, minWidth: 0 }}>{child}</View> : null))}
    </View>
  );
}
