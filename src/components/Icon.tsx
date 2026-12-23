import createIconSet from '@expo/vector-icons/createIconSet';

import { usePalette } from '@/hooks/use-palette';
import glyphs from '@/theme/icons.json';

export type IconName = keyof typeof glyphs;

// Ionicons cut down to the icons in use (scripts/assets/fonts.py), 27 KB in place of 390 KB.
const Ionicons = createIconSet(glyphs, 'TripwiseIcons', require('../../assets/fonts/TripwiseIcons.ttf'));

/** Decorative by default: the button or row around it carries the label. */
export function Icon({ name, size = 22, color }: { name: IconName; size?: number; color?: string }) {
  const { colors } = usePalette();
  return <Ionicons name={name} size={size} color={color ?? colors.text} aria-hidden allowFontScaling={false} />;
}
