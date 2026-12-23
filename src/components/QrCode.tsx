import QRCode from 'qrcode';
import { useMemo } from 'react';
import { View } from 'react-native';

const QUIET = 4;

/** Drawn with views, so it works without a canvas. QR codes stay dark on white in both themes for scanners. */
export function QrCode({ value, label, size = 200 }: { value: string; label: string; size?: number }) {
  const { count, runs } = useMemo(() => {
    const { modules } = QRCode.create(value, { errorCorrectionLevel: 'M' });
    const found: { x: number; y: number; width: number }[] = [];
    for (let y = 0; y < modules.size; y += 1) {
      for (let x = 0; x < modules.size; x += 1) {
        if (!modules.get(y, x)) continue;
        const last = found[found.length - 1];
        if (last && last.y === y && last.x + last.width === x) last.width += 1;
        else found.push({ x, y, width: 1 });
      }
    }
    return { count: modules.size + QUIET * 2, runs: found };
  }, [value]);
  const cell = size / count;
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={label} style={{ width: size, height: size, backgroundColor: '#FFFFFF' }}>
      {runs.map((run) => (
        <View
          key={`${run.x}-${run.y}`}
          style={{ position: 'absolute', left: (run.x + QUIET) * cell, top: (run.y + QUIET) * cell, width: run.width * cell + 0.3, height: cell + 0.3, backgroundColor: '#000000' }}
        />
      ))}
    </View>
  );
}
