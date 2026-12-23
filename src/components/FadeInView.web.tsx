import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';

import type { FadeInProps } from './FadeInView';

const KEYFRAMES = `@keyframes tw-near{from{opacity:0;transform:translateY(12px)}}
@keyframes tw-bottom{from{transform:translateY(100%)}}
@keyframes tw-right{from{transform:translateX(100%)}}
@keyframes tw-shake{20%{transform:translateX(-6px)}40%{transform:translateX(6px)}60%{transform:translateX(-4px)}80%{transform:translateX(4px)}}
@media (prefers-reduced-motion: reduce){.tw-in{animation:none!important}}`;

/** Same entrance as the app, in CSS: it runs off the main thread and keeps Reanimated out of the web download. */
export function FadeInView({ children, index = 0, from = 'near', style }: FadeInProps) {
  return (
    <div
      className="tw-in"
      style={{
        display: 'flex',
        flexDirection: 'column',
        ...(StyleSheet.flatten(style as StyleProp<ViewStyle>) as React.CSSProperties),
        animation: `tw-${from} ${from === 'shake' ? 300 : 220}ms ease-out ${Math.min(index, 5) * 40}ms backwards`,
      }}
    >
      <style href="tripwise-enter" precedence="default">
        {KEYFRAMES}
      </style>
      {children}
    </div>
  );
}
