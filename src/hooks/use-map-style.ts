import { useEffect, useMemo, useState } from 'react';

import { adaptMapStyle, loadMapStyle, type MapStyle } from '@/lib/mapStyle';
import { useAppStore } from '@/store/app-store';
import { mapStyles } from '@/theme/tokens';

/** Shown while the base map loads or when it is unreachable; stops and labels still render on it. */
const emptyStyle: MapStyle = { version: 8, sources: {}, layers: [] };

export function useMapStyle(dark: boolean | undefined, terrain: boolean | undefined): MapStyle {
  const locale = useAppStore((state) => state.locale);
  const url = dark ? mapStyles.dark : mapStyles.light;
  const [base, setBase] = useState<MapStyle | null>(null);

  useEffect(() => {
    let active = true;
    loadMapStyle(url)
      .then((style) => active && setBase(style))
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [url]);

  return useMemo(() => (base ? adaptMapStyle(base, locale, terrain) : emptyStyle), [base, locale, terrain]);
}
