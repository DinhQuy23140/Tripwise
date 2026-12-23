import i18next from 'i18next';
import { Alert, Platform } from 'react-native';

/** Asks before something is deleted, with the dialog each platform's users know. */
export function confirm(message: string): Promise<boolean> {
  if (Platform.OS === 'web') return Promise.resolve(window.confirm(message));
  return new Promise((resolve) => {
    Alert.alert(
      message,
      undefined,
      [
        { text: i18next.t('common.cancel'), style: 'cancel', onPress: () => resolve(false) },
        { text: i18next.t('common.remove'), style: 'destructive', onPress: () => resolve(true) },
      ],
      { cancelable: true, onDismiss: () => resolve(false) },
    );
  });
}
