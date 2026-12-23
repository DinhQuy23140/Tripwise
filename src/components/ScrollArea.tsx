import { useEffect, useImperativeHandle, useRef, type Ref } from 'react';
import type { ScrollViewInstance, ScrollViewProps } from 'react-native';
import { KeyboardAwareScrollView, KeyboardController, KeyboardEvents, type KeyboardAwareScrollViewRef } from 'react-native-keyboard-controller';

/** Room under the focused field for the button that follows it. */
const BELOW_FIELD = 88;

export function ScrollArea({ ref, onFocus, ...props }: ScrollViewProps & { ref?: Ref<ScrollViewInstance> }) {
  const area = useRef<KeyboardAwareScrollViewRef>(null);
  useImperativeHandle(ref, () => area.current as unknown as ScrollViewInstance);
  // On Android an empty field reports its caret late, so the list would wait for the first letter before moving.
  useEffect(() => {
    const shown = KeyboardEvents.addListener('keyboardDidShow', () => area.current?.assureFocusedInputVisible());
    return () => shown.remove();
  }, []);
  return (
    <KeyboardAwareScrollView
      ref={area}
      bottomOffset={BELOW_FIELD}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="interactive"
      onFocus={(event) => {
        onFocus?.(event);
        if (KeyboardController.isVisible()) area.current?.assureFocusedInputVisible();
      }}
      {...props}
    />
  );
}
