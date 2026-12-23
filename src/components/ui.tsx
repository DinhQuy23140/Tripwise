import { useEffect, useState } from 'react';
import { ActivityIndicator, Animated, KeyboardAvoidingView, Platform, Pressable, Text, TextInput, View, type TextInputProps } from 'react-native';

import { usePalette } from '@/hooks/use-palette';
import { useReducedMotion } from '@/hooks/use-reduced-motion';

export function Screen({ children }: { children: React.ReactNode }) {
  const { colors } = usePalette();
  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.background }}
      // Android draws edge to edge, so the window keeps its size when the keyboard opens.
      behavior={Platform.OS === 'web' ? undefined : 'padding'}
    >
      {children}
    </KeyboardAvoidingView>
  );
}

export function Title({ children }: { children: React.ReactNode }) {
  const { colors } = usePalette();
  return (
    <Text accessibilityRole="header" style={{ color: colors.textPrimary, fontSize: 24, fontWeight: '700' }}>
      {children}
    </Text>
  );
}

export function Body({ children }: { children: React.ReactNode }) {
  const { colors } = usePalette();
  return <Text style={{ color: colors.textSecondary, fontSize: 15, lineHeight: 22 }}>{children}</Text>;
}

export function Card({ children }: { children: React.ReactNode }) {
  const { colors } = usePalette();
  return (
    <View
      style={{
        backgroundColor: colors.surface,
        borderColor: colors.border,
        borderWidth: 1,
        borderRadius: 16,
        padding: 14,
        gap: 8,
      }}
    >
      {children}
    </View>
  );
}

/** When `onPress` returns a promise, the button shows progress and ignores presses until it settles. */
export function Button({
  label,
  onPress,
  tone = 'primary',
  disabled = false,
}: {
  label: string;
  onPress: () => unknown;
  tone?: 'primary' | 'secondary';
  disabled?: boolean;
}) {
  const { colors } = usePalette();
  const [pending, setPending] = useState(false);
  const background = disabled ? colors.disabled : tone === 'primary' ? colors.primary : colors.surfaceSecondary;
  const color = tone === 'primary' ? colors.onPrimary : colors.textPrimary;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: disabled || pending, busy: pending }}
      disabled={disabled || pending}
      onPress={() => {
        const work = onPress();
        if (!(work instanceof Promise)) return;
        setPending(true);
        work.catch(() => undefined).finally(() => setPending(false));
      }}
      style={({ pressed }) => ({
        minHeight: 44,
        borderRadius: 12,
        paddingHorizontal: 14,
        paddingVertical: 8,
        flexDirection: 'row',
        gap: 8,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: background,
        opacity: pressed ? 0.8 : 1,
      })}
    >
      {pending ? <ActivityIndicator size="small" color={color} /> : null}
      <Text style={{ color, fontWeight: '700', flexShrink: 1, textAlign: 'center' }}>{label}</Text>
    </Pressable>
  );
}

export function Field({ error, ...props }: TextInputProps & { label: string; error?: string }) {
  const { colors } = usePalette();
  const [focused, setFocused] = useState(false);
  return (
    <View style={{ gap: 6 }}>
      <Text style={{ color: colors.textSecondary }}>{props.label}</Text>
      <TextInput
        accessibilityLabel={props.label}
        {...props}
        onFocus={(event) => {
          setFocused(true);
          props.onFocus?.(event);
        }}
        onBlur={(event) => {
          setFocused(false);
          props.onBlur?.(event);
        }}
        placeholderTextColor={colors.textSecondary}
        style={{
          minHeight: 44,
          borderWidth: 1,
          borderColor: error ? colors.error : focused ? colors.focus : colors.border,
          borderRadius: 12,
          paddingHorizontal: 12,
          paddingVertical: 8,
          color: colors.textPrimary,
          backgroundColor: colors.surface,
        }}
      />
      {error ? (
        <Text accessibilityLiveRegion="polite" style={{ color: colors.error }}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}

/** Placeholder with the size of the content that is loading. It stays still when motion is reduced. */
export function Skeleton({ height, width = '100%' }: { height: number | `${number}%`; width?: number | `${number}%` }) {
  const { colors } = usePalette();
  const still = useReducedMotion();
  const [opacity] = useState(() => new Animated.Value(1));
  useEffect(() => {
    if (still) return;
    const step = (toValue: number) => Animated.timing(opacity, { toValue, duration: 700, useNativeDriver: Platform.OS !== 'web' });
    const pulse = Animated.loop(Animated.sequence([step(0.5), step(1)]));
    pulse.start();
    return () => pulse.stop();
  }, [opacity, still]);
  return <Animated.View aria-hidden style={{ height, width, borderRadius: 12, backgroundColor: colors.surfaceSecondary, opacity }} />;
}

/** First-load placeholder shaped like a title followed by cards. */
export function SkeletonScreen() {
  return (
    <Screen>
      <View style={{ padding: 16, paddingTop: 48, gap: 14 }}>
        <Skeleton height={30} width="60%" />
        <Skeleton height={44} />
        <Skeleton height={150} />
        <Skeleton height={150} />
      </View>
    </Screen>
  );
}
