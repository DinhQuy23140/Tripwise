import { accents, themeColors, type AccentName, type ThemeMode } from '../../src/theme/tokens';

function luminance(color: string) {
  const [r, g, b] = [1, 3, 5].map((at) => {
    const value = parseInt(color.slice(at, at + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(front: string, back: string) {
  const [high, low] = [luminance(front), luminance(back)].sort((a, b) => b - a);
  return (high + 0.05) / (low + 0.05);
}

const cases = (Object.keys(accents) as AccentName[]).flatMap((accent) => (['light', 'dark'] as ThemeMode[]).map((mode) => [accent, mode] as const));

test.each(cases)('text in the %s accent, %s theme reaches 4.5:1', (accent, mode) => {
  const c = themeColors(mode, accent);
  const pairs: [string, string, string][] = [
    ['text on page', c.text, c.bg],
    ['text on card', c.text, c.card],
    ['text on selected', c.text, c.soft],
    ['muted on page', c.muted, c.bg],
    ['muted on card', c.muted, c.card],
    ['muted on selected', c.muted, c.soft],
    ['muted on track', c.muted, c.track],
    ['accent on page', c.accent, c.bg],
    ['accent on card', c.accent, c.card],
    ['accent on soft', c.accent, c.soft],
    ['button label', c.onAccent, c.accent],
    ['warning on card', c.warning, c.card],
    ['warning on its box', c.warning, c.warningSoft],
    ['text on warning box', c.text, c.warningSoft],
    ['danger on card', c.danger, c.card],
    ['danger on its box', c.danger, c.dangerSoft],
    ['toast', c.bg, c.text],
  ];
  const low = pairs.filter(([, front, back]) => contrast(front, back) < 4.5).map(([name, front, back]) => `${name}: ${contrast(front, back).toFixed(2)}`);
  expect(low).toEqual([]);
  // Input outlines and icons need 3:1.
  expect(contrast(c.field, c.bg)).toBeGreaterThanOrEqual(3);
});
