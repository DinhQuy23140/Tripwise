import { useEffect } from 'react';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { create } from 'zustand';

import { usePalette } from '@/hooks/use-palette';
import { TOUCH, radius, space } from '@/theme/tokens';

import { FadeInView } from './FadeInView';
import { Icon } from './Icon';
import { Txt } from './ui';

type ToastData = { id: number; text: string; failed?: boolean; action?: { label: string; onPress: () => void } };

const useToast = create<{ toast: ToastData | null }>(() => ({ toast: null }));

export function showToast(text: string, options: Omit<ToastData, 'id' | 'text'> = {}) {
  useToast.setState({ toast: { id: Date.now(), text, ...options } });
}

/** Short result of an action. Errors and offers to undo stay longer because they need a decision. */
export function ToastHost() {
  const { colors } = usePalette();
  const insets = useSafeAreaInsets();
  const toast = useToast((state) => state.toast);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => useToast.setState({ toast: null }), toast.failed || toast.action ? 7000 : 3500);
    return () => clearTimeout(timer);
  }, [toast]);
  if (!toast) return null;
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: space.lg, right: space.lg, bottom: insets.bottom + 76, alignItems: 'center' }}>
      <FadeInView key={toast.id}>
        <View
          role="status"
          accessibilityLiveRegion={toast.failed ? 'assertive' : 'polite'}
          style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: TOUCH, maxWidth: 520, paddingHorizontal: space.lg, borderRadius: radius.md, backgroundColor: colors.text, boxShadow: '0 4px 16px rgba(0,0,0,0.25)' }}
        >
          <Icon name={toast.failed ? 'alert-circle-outline' : 'checkmark-circle-outline'} color={colors.bg} size={20} />
          <Txt size="sm" color={colors.bg} style={{ flexShrink: 1, paddingVertical: space.sm }}>
            {toast.text}
          </Txt>
          {toast.action ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                toast.action?.onPress();
                useToast.setState({ toast: null });
              }}
              style={{ minHeight: TOUCH, justifyContent: 'center', paddingLeft: space.sm }}
            >
              <Txt size="sm" weight="700" color={colors.bg} style={{ textDecorationLine: 'underline' }}>
                {toast.action.label}
              </Txt>
            </Pressable>
          ) : null}
        </View>
      </FadeInView>
    </View>
  );
}
