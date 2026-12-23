export type AccentName = 'forest' | 'sea' | 'sunset';
export type ThemeMode = 'light' | 'dark';

export type ThemeColors = {
  bg: string;
  card: string;
  text: string;
  muted: string;
  border: string;
  /** Outline of inputs, strong enough to show where to type. */
  field: string;
  accent: string;
  onAccent: string;
  /** Quiet accent background for selected items and secondary buttons. */
  soft: string;
  track: string;
  warning: string;
  warningSoft: string;
  danger: string;
  dangerSoft: string;
  /** Shades of the accent, for charts and kinds of stops that always carry a label too. */
  shades: string[];
};

const hex = (value: number) => Math.round(value).toString(16).padStart(2, '0');

/** `share` of `front` painted over `back`. */
export function mix(front: string, back: string, share: number): string {
  const part = (color: string, at: number) => parseInt(color.slice(at, at + 2), 16);
  return `#${[1, 3, 5].map((at) => hex(part(front, at) * share + part(back, at) * (1 - share))).join('')}`.toUpperCase();
}

const base = {
  light: { bg: '#F5F7F6', card: '#FFFFFF', text: '#1F2D29', muted: '#56655F', warning: '#8A5A14', danger: '#9C3D36', onAccent: '#FFFFFF' },
  dark: { bg: '#121A18', card: '#1B2623', text: '#E4ECE9', muted: '#A3B3AE', warning: '#DDB574', danger: '#E39A92', onAccent: '#10201B' },
};

export const accents: Record<AccentName, Record<ThemeMode, string>> = {
  forest: { light: '#2F6F5A', dark: '#86C5AD' },
  sea: { light: '#2F6485', dark: '#8FC0DC' },
  sunset: { light: '#8F4F63', dark: '#DDA5B6' },
};

const cache = new Map<string, ThemeColors>();

export function themeColors(mode: ThemeMode, accent: AccentName = 'forest'): ThemeColors {
  const key = `${mode}-${accent}`;
  const known = cache.get(key);
  if (known) return known;
  const tone = base[mode];
  const main = accents[accent][mode];
  const colors: ThemeColors = {
    ...tone,
    border: mix(tone.muted, tone.card, 0.22),
    field: mix(tone.muted, tone.card, 0.75),
    accent: main,
    soft: mix(main, tone.card, mode === 'dark' ? 0.16 : 0.1),
    track: mix(tone.muted, tone.card, 0.18),
    warningSoft: mix(tone.warning, tone.card, 0.12),
    dangerSoft: mix(tone.danger, tone.card, 0.12),
    shades: [1, 0.8, 0.62, 0.46, 0.32].map((share) => mix(main, tone.card, share)),
  };
  cache.set(key, colors);
  return colors;
}

/** Text and scrims that sit on pictures look the same in both themes. */
export const onImage = { text: '#FFFFFF', scrim: ['rgba(12,22,19,0.12)', 'rgba(12,22,19,0.42)', 'rgba(12,22,19,0.82)'], dim: 'rgba(12,22,19,0.28)', button: 'rgba(12,22,19,0.55)' } as const;
export const backdrop = 'rgba(8,14,12,0.5)';

export const font = { family: 'Be Vietnam Pro', size: { xs: 12, sm: 14, md: 16, lg: 20, xl: 24, xxl: 32 } } as const;
export const webFontStack = `'Be Vietnam Pro', system-ui, -apple-system, 'Segoe UI', 'Hiragino Sans', 'Noto Sans JP', sans-serif`;
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
export const radius = { sm: 8, md: 12, lg: 16 } as const;
export const breakpoint = { medium: 768, wide: 1024 } as const;
export const TOUCH = 48;

export const mapStyles = {
  light: 'https://tiles.openfreemap.org/styles/liberty',
  dark: 'https://tiles.openfreemap.org/styles/dark',
};
