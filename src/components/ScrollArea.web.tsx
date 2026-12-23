import type { Ref } from 'react';
import { ScrollView, type ScrollViewInstance, type ScrollViewProps } from 'react-native';

export function ScrollArea({ ref, ...props }: ScrollViewProps & { ref?: Ref<ScrollViewInstance> }) {
  return <ScrollView ref={ref} keyboardShouldPersistTaps="handled" {...props} />;
}
