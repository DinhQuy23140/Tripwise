import { KeyboardController } from 'react-native-keyboard-controller';

/** "Next" on the keyboard moves to the field below. */
export function focusNext() {
  KeyboardController.setFocusTo('next');
}
