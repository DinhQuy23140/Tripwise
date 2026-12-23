import { useEffect, useState, type Ref } from 'react';
import { ActivityIndicator, Animated, Platform, Pressable, StyleSheet, Text, TextInput, View, type StyleProp, type TextInputInstance, type TextInputProps, type TextProps, type TextStyle, type ViewStyle } from 'react-native';

import { usePalette } from '@/hooks/use-palette';
import { useReducedMotion } from '@/hooks/use-reduced-motion';
import { focusNext } from '@/lib/focusNext';
import { TOUCH, font, radius, space } from '@/theme/tokens';

import { Icon, type IconName } from './Icon';

type TextSize = keyof typeof font.size;

export function Txt({
  size = 'md',
  weight = '400',
  color,
  center,
  style,
  ...props
}: TextProps & { size?: TextSize; weight?: '400' | '600' | '700'; color?: string; center?: boolean; style?: StyleProp<TextStyle> }) {
  const { colors } = usePalette();
  const fontSize = font.size[size];
  return (
    <Text
      {...props}
      style={[
        { fontFamily: font.family, fontSize, fontWeight: weight, lineHeight: Math.round(fontSize * (fontSize > 18 ? 1.3 : 1.5)), color: color ?? colors.text },
        center && { textAlign: 'center' },
        style,
      ]}
    />
  );
}

export function Title({ children }: { children: React.ReactNode }) {
  return (
    <Txt accessibilityRole="header" size="lg" weight="700">
      {children}
    </Txt>
  );
}

export function Body({ children, lines }: { children: React.ReactNode; lines?: number }) {
  const { colors } = usePalette();
  return (
    <Txt size="sm" color={colors.muted} numberOfLines={lines}>
      {children}
    </Txt>
  );
}

/** One level of framing: nothing inside a card gets a frame of its own. */
export function Card({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const { mode, colors } = usePalette();
  return (
    <View
      style={[
        { backgroundColor: colors.card, borderRadius: radius.lg, padding: space.lg, gap: space.sm, overflow: 'hidden' },
        mode === 'light' ? { boxShadow: '0 1px 3px rgba(31,45,41,0.08), 0 4px 14px rgba(31,45,41,0.05)' } : { borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border },
        style,
      ]}
    >
      {children}
    </View>
  );
}

const pressable = Platform.OS === 'web' ? ({ transitionProperty: 'transform, opacity, background-color', transitionDuration: '120ms' } as object) : null;

/** Visible within one frame of the touch, before any work starts. */
export const pressStyle = (pressed: boolean): StyleProp<ViewStyle> => [pressable, pressed ? { opacity: 0.75, transform: [{ scale: 0.98 }] } : { transform: [{ scale: 1 }] }];

type Tone = 'primary' | 'secondary' | 'ghost' | 'danger';

/** When `onPress` returns a promise, the button shows progress and ignores presses until it settles. */
export function Button({
  label,
  onPress,
  tone = 'primary',
  disabled = false,
  icon,
  accessibilityLabel,
}: {
  label: string;
  onPress: () => unknown;
  tone?: Tone;
  disabled?: boolean;
  icon?: IconName;
  accessibilityLabel?: string;
}) {
  const { colors } = usePalette();
  const [pending, setPending] = useState(false);
  const background = { primary: colors.accent, secondary: colors.soft, ghost: 'transparent', danger: colors.dangerSoft }[tone];
  const color = disabled ? colors.muted : { primary: colors.onAccent, secondary: colors.accent, ghost: colors.accent, danger: colors.danger }[tone];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      aria-disabled={disabled || pending}
      aria-busy={pending}
      disabled={disabled || pending}
      onPress={() => {
        const work = onPress();
        if (!(work instanceof Promise)) return;
        setPending(true);
        work.catch(() => undefined).finally(() => setPending(false));
      }}
      style={({ pressed }) => [
        {
          minHeight: TOUCH,
          borderRadius: radius.md,
          paddingHorizontal: tone === 'ghost' ? space.sm : space.lg,
          paddingVertical: space.sm,
          flexDirection: 'row',
          gap: space.sm,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: disabled && tone !== 'ghost' ? colors.track : background,
        },
        pressStyle(pressed),
      ]}
    >
      {pending ? <ActivityIndicator size="small" color={color} /> : icon ? <Icon name={icon} size={20} color={color} /> : null}
      <Txt size="md" weight="600" color={color} center style={{ flexShrink: 1 }}>
        {label}
      </Txt>
    </Pressable>
  );
}

export function IconButton({
  icon,
  label,
  onPress,
  color,
  background = 'transparent',
  disabled = false,
  size = TOUCH,
  selected,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
  color?: string;
  background?: string;
  disabled?: boolean;
  size?: number;
  selected?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      aria-selected={selected}
      aria-disabled={disabled}
      disabled={disabled}
      onPress={onPress}
      hitSlop={Math.max(0, (TOUCH - size) / 2)}
      style={({ pressed }) => [
        { width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: background, opacity: disabled ? 0.4 : 1 },
        !disabled && pressStyle(pressed),
      ]}
    >
      <Icon name={icon} size={Math.round(size * 0.48)} color={color} />
    </Pressable>
  );
}

export type FieldProps = Omit<TextInputProps, 'style'> & {
  label: string;
  error?: string;
  hint?: string;
  suffix?: string;
  /** The keyboard's action key moves on to the field below. */
  next?: boolean;
  ref?: Ref<TextInputInstance>;
};

export function Field({ error, hint, suffix, next, label, ref, ...props }: FieldProps) {
  const { colors } = usePalette();
  const [focused, setFocused] = useState(false);
  return (
    <View style={{ gap: space.xs }}>
      <Txt size="sm" weight="600" color={colors.muted}>
        {label}
      </Txt>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          minHeight: TOUCH,
          borderWidth: focused || error ? 2 : 1,
          margin: focused || error ? 0 : 1,
          borderColor: error ? colors.danger : focused ? colors.accent : colors.field,
          borderRadius: radius.md,
          backgroundColor: props.editable === false ? colors.track : colors.card,
          paddingRight: suffix ? space.md : 0,
        }}
      >
        <TextInput
          ref={ref}
          accessibilityLabel={label}
          aria-invalid={Boolean(error)}
          returnKeyType={next ? 'next' : props.multiline ? undefined : 'done'}
          submitBehavior={next ? 'submit' : undefined}
          onSubmitEditing={next ? focusNext : undefined}
          {...props}
          onFocus={(event) => {
            setFocused(true);
            props.onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            props.onBlur?.(event);
          }}
          placeholderTextColor={colors.muted}
          style={[
            { flex: 1, minWidth: 0, minHeight: props.multiline ? 88 : TOUCH - 4, paddingHorizontal: space.md, paddingVertical: space.sm, fontFamily: font.family, fontSize: 16, color: colors.text },
            props.multiline && { textAlignVertical: 'top' },
            Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
          ]}
        />
        {suffix ? (
          <Txt size="sm" color={colors.muted}>
            {suffix}
          </Txt>
        ) : null}
      </View>
      {error ? (
        <Txt size="sm" color={colors.danger} accessibilityLiveRegion="polite">
          {error}
        </Txt>
      ) : hint ? (
        <Txt size="xs" color={colors.muted}>
          {hint}
        </Txt>
      ) : null}
    </View>
  );
}

const grouped = (value: string) => value.replace(/\D/g, '').replace(/^0+(?=\d)/, '').replace(/\B(?=(\d{3})+(?!\d))/g, '.');

/** Shows 3.000.000 while the app keeps plain digits. */
export function MoneyField({ value, onChangeText, ...props }: Omit<FieldProps, 'suffix' | 'keyboardType'> & { value: string; onChangeText: (digits: string) => void }) {
  return <Field {...props} value={grouped(value)} suffix="₫" keyboardType="number-pad" onChangeText={(text) => onChangeText(text.replace(/\D/g, ''))} />;
}

/** `role="checkbox"` for choices that combine, `radio` when picking one replaces the other. */
export function Chip({ label, selected, onPress, icon, role = 'radio', accessibilityLabel }: { label: string; selected: boolean; onPress: () => void; icon?: IconName; role?: 'radio' | 'checkbox'; accessibilityLabel?: string }) {
  const { colors } = usePalette();
  const color = selected ? colors.onAccent : colors.text;
  return (
    <Pressable
      role={role}
      aria-checked={selected}
      accessibilityLabel={accessibilityLabel ?? label}
      onPress={onPress}
      hitSlop={4}
      style={({ pressed }) => [
        { minHeight: 40, borderRadius: 20, paddingHorizontal: space.md, flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center', backgroundColor: selected ? colors.accent : colors.soft },
        pressStyle(pressed),
      ]}
    >
      {icon ? <Icon name={icon} size={18} color={color} /> : null}
      <Txt size="sm" weight="600" color={color}>
        {label}
      </Txt>
    </Pressable>
  );
}

export function Wrap({ children, label }: { children: React.ReactNode; label?: string }) {
  return (
    <View accessibilityLabel={label} role={label ? 'group' : undefined} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
      {children}
    </View>
  );
}

export function Segmented<T extends string>({ label, options, value, onChange }: { label: string; options: { value: T; label: string; icon?: IconName }[]; value: T; onChange: (value: T) => void }) {
  const { colors } = usePalette();
  return (
    <View role="radiogroup" aria-label={label} style={{ flexDirection: 'row', backgroundColor: colors.track, borderRadius: radius.md, padding: 4, gap: 4 }}>
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            role="radio"
            aria-checked={selected}
            accessibilityLabel={option.label}
            onPress={() => onChange(option.value)}
            style={({ pressed }) => [
              { flex: 1, minHeight: 44, borderRadius: radius.sm, paddingHorizontal: 4, flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center', backgroundColor: selected ? colors.card : 'transparent' },
              pressStyle(pressed),
            ]}
          >
            {option.icon ? <Icon name={option.icon} size={18} color={selected ? colors.accent : colors.muted} /> : null}
            <Txt size="sm" weight={selected ? '700' : '600'} color={selected ? colors.accent : colors.muted} center style={{ flexShrink: 1 }}>
              {option.label}
            </Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Tag({ label, tone = 'accent', icon }: { label: string; tone?: 'accent' | 'warning' | 'muted'; icon?: IconName }) {
  const { colors } = usePalette();
  const [background, color] = { accent: [colors.soft, colors.accent], warning: [colors.warningSoft, colors.warning], muted: [colors.track, colors.muted] }[tone];
  return (
    <View style={{ flexDirection: 'row', gap: 4, alignItems: 'center', alignSelf: 'flex-start', backgroundColor: background, borderRadius: 12, paddingHorizontal: space.sm, paddingVertical: 2 }}>
      {icon ? <Icon name={icon} size={14} color={color} /> : null}
      <Txt size="xs" weight="600" color={color}>
        {label}
      </Txt>
    </View>
  );
}

export function ProgressBar({ value, tone = 'accent', color, label }: { value: number; tone?: 'accent' | 'warning'; color?: string; label?: string }) {
  const { colors } = usePalette();
  const share = Math.max(0, Math.min(1, value));
  return (
    <View role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(share * 100)} style={{ height: 8, borderRadius: 4, backgroundColor: colors.track, overflow: 'hidden' }}>
      <View style={[{ height: 8, borderRadius: 4, width: `${share * 100}%`, backgroundColor: color ?? (tone === 'warning' ? colors.warning : colors.accent) }, Platform.OS === 'web' && ({ transitionProperty: 'width', transitionDuration: '220ms' } as object)]} />
    </View>
  );
}

/** Number first, unit and name under it. */
export function Stats({ items }: { items: { label: string; value: string }[] }) {
  const { colors } = usePalette();
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: space.md, columnGap: space.lg }}>
      {items.map((item) => (
        <View key={item.label} style={{ flexGrow: 1, flexBasis: 120 }}>
          <Txt size="lg" weight="700">
            {item.value}
          </Txt>
          <Txt size="xs" color={colors.muted}>
            {item.label}
          </Txt>
        </View>
      ))}
    </View>
  );
}

/** Flat row with a dividing line, for menus and settings. */
export function ListRow({
  title,
  sub,
  icon,
  right,
  onPress,
  danger,
  disabled,
  last,
  role = 'button',
  checked,
}: {
  title: string;
  sub?: string;
  icon?: IconName;
  right?: React.ReactNode;
  onPress?: () => void;
  danger?: boolean;
  disabled?: boolean;
  last?: boolean;
  role?: 'button' | 'checkbox' | 'link';
  checked?: boolean;
}) {
  const { colors } = usePalette();
  const color = danger ? colors.danger : colors.text;
  const content = (
    <>
      {icon ? <Icon name={icon} color={danger ? colors.danger : colors.accent} /> : null}
      <View style={{ flex: 1, minWidth: 0 }}>
        <Txt color={color}>{title}</Txt>
        {sub ? (
          <Txt size="sm" color={colors.muted}>
            {sub}
          </Txt>
        ) : null}
      </View>
      {right}
    </>
  );
  const row = { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 56, paddingVertical: space.sm, borderBottomWidth: last ? 0 : StyleSheet.hairlineWidth, borderColor: colors.border, opacity: disabled ? 0.5 : 1 } as const;
  if (!onPress) return <View style={row}>{content}</View>;
  return (
    <Pressable role={role} accessibilityLabel={title} aria-checked={role === 'checkbox' ? checked : undefined} aria-disabled={disabled} disabled={disabled} onPress={onPress} style={({ pressed }) => [row, pressStyle(pressed)]}>
      {content}
    </Pressable>
  );
}

/** Empty, failed or gated screens: what happened and the way out. */
export function StateView({ icon, title, body, action }: { icon: IconName; title: string; body?: string; action?: React.ReactNode }) {
  const { colors } = usePalette();
  return (
    <View style={{ alignItems: 'center', gap: space.sm, paddingVertical: space.xxl, paddingHorizontal: space.lg }}>
      <Icon name={icon} size={40} color={colors.accent} />
      <Txt weight="600" center>
        {title}
      </Txt>
      {body ? (
        <Txt size="sm" color={colors.muted} center style={{ maxWidth: 420 }}>
          {body}
        </Txt>
      ) : null}
      {action ? <View style={{ marginTop: space.sm }}>{action}</View> : null}
    </View>
  );
}

export function Notice({ children, tone = 'accent', action }: { children: React.ReactNode; tone?: 'accent' | 'warning' | 'danger'; action?: React.ReactNode }) {
  const { colors } = usePalette();
  const [background, color, icon] = (
    { accent: [colors.soft, colors.accent, 'information-circle-outline'], warning: [colors.warningSoft, colors.warning, 'warning-outline'], danger: [colors.dangerSoft, colors.danger, 'alert-circle-outline'] } as const
  )[tone];
  return (
    <View accessibilityLiveRegion="polite" style={{ flexDirection: 'row', gap: space.md, backgroundColor: background, borderRadius: radius.md, padding: space.md }}>
      <Icon name={icon} color={color} size={20} />
      <View style={{ flex: 1, gap: space.sm, alignItems: 'flex-start' }}>
        <Txt size="sm">{children}</Txt>
        {action}
      </View>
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
  return <Animated.View aria-hidden style={{ height, width, borderRadius: radius.md, backgroundColor: colors.track, opacity }} />;
}

/** First-load placeholder with the shape of a banner and cards. */
export function SkeletonScreen() {
  const { colors } = usePalette();
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg, gap: space.lg }}>
      <Skeleton height={190} />
      <View style={{ paddingHorizontal: space.lg, gap: space.lg }}>
        <Skeleton height={28} width="60%" />
        <Skeleton height={150} />
        <Skeleton height={150} />
      </View>
    </View>
  );
}
