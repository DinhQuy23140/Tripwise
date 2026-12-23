import type { LocaleCode } from './types';

type StyleLayer = {
  id: string;
  type: string;
  source?: string;
  'source-layer'?: string;
  filter?: unknown;
  layout?: Record<string, unknown>;
  paint?: Record<string, unknown>;
};

export type MapStyle = {
  version: 8;
  sources: Record<string, unknown>;
  layers: StyleLayer[];
  terrain?: unknown;
  [key: string]: unknown;
};

/** Labels drawn by the app on every map, in Vietnamese for every locale. */
export const sovereigntyLabels = [
  { id: 'hoang-sa', lng: 112.0, lat: 16.5, name: 'Quần đảo Hoàng Sa' },
  { id: 'truong-sa', lng: 111.92, lat: 8.64, name: 'Quần đảo Trường Sa' },
  { id: 'bien-dong', lng: 113.2, lat: 12.8, name: 'Biển Đông' },
];

/** Covers both archipelagos and stays clear of the Vietnamese, Hainan, Palawan and Borneo coasts. */
const archipelagoArea = {
  type: 'Polygon',
  coordinates: [
    [
      [110.2, 17.9],
      [113.5, 17.9],
      [117.5, 16],
      [117.5, 12],
      [116.8, 10.5],
      [116.2, 8.5],
      [114.5, 7],
      [111.5, 6.2],
      [110, 7.5],
      [110.2, 17.9],
    ],
  ],
};

const nameFields: Record<LocaleCode, string[]> = {
  vi: ['name:vi', 'name:latin', 'name_en', 'name'],
  en: ['name:en', 'name_en', 'name:latin', 'name'],
  ja: ['name:ja', 'name:latin', 'name_en', 'name'],
};

function withFilter(layer: StyleLayer, ...conditions: unknown[]): StyleLayer {
  return { ...layer, filter: ['all', ...(layer.filter ? [layer.filter] : []), ...conditions] };
}

export function adaptMapStyle(style: MapStyle, locale: LocaleCode, terrain = false): MapStyle {
  const layers = style.layers.map((layer) => {
    let next = layer.paint ? { ...layer, paint: mutePaint(layer.paint) as Record<string, unknown> } : layer;
    if (layer['source-layer'] === 'boundary') {
      next = withFilter(next, ['!=', ['get', 'maritime'], 1], ['!', ['within', archipelagoArea]]);
    }
    if (layer.type === 'symbol' && layer['source-layer']) {
      next = withFilter(next, ['!', ['within', archipelagoArea]]);
      if (layer['source-layer'] === 'water_name') {
        next = withFilter(next, ['!', ['in', ['get', 'class'], ['literal', ['sea', 'ocean']]]]);
      }
      if (JSON.stringify(layer.layout?.['text-field'] ?? '').includes('name')) {
        next = {
          ...next,
          layout: { ...next.layout, 'text-field': ['coalesce', ...nameFields[locale].map((field) => ['get', field])] },
        };
      }
    }
    return next;
  });
  if (!terrain) return { ...style, layers };

  const firstSymbol = layers.findIndex((layer) => layer.type === 'symbol');
  const at = firstSymbol < 0 ? layers.length : firstSymbol;
  const hillshade: StyleLayer = { id: 'terrain-hillshade', type: 'hillshade', source: 'terrain-dem' };
  return {
    ...style,
    sources: {
      ...style.sources,
      'terrain-dem': {
        type: 'raster-dem',
        tiles: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'],
        encoding: 'terrarium',
        tileSize: 256,
        maxzoom: 14,
        attribution: 'Mapzen Terrain Tiles',
      },
    },
    terrain: { source: 'terrain-dem', exaggeration: 1.3 },
    layers: [...layers.slice(0, at), hillshade, ...layers.slice(at)],
  };
}

/** Lowers the saturation of one colour so the route and pins stand out. Anything that is not a colour is returned as is. */
export function muteColor(value: string): string {
  const keep = 0.55;
  const hsl = /^(hsla?\([^,]+,\s*)([\d.]+)(%.*)$/i.exec(value);
  if (hsl) return `${hsl[1]}${Math.round(Number(hsl[2]) * keep)}${hsl[3]}`;
  const short = /^#([\da-f])([\da-f])([\da-f])$/i.exec(value);
  const long = /^#([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(value);
  const rgb = /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*(?:,\s*([\d.]+)\s*)?\)$/i.exec(value);
  const parts = short ? short.slice(1).map((part) => parseInt(part + part, 16)) : long ? long.slice(1).map((part) => parseInt(part, 16)) : rgb ? rgb.slice(1, 4).map(Number) : null;
  if (!parts) return value;
  const grey = parts[0] * 0.3 + parts[1] * 0.59 + parts[2] * 0.11;
  return `rgba(${parts.map((part) => Math.round(grey + (part - grey) * keep)).join(',')},${rgb?.[4] ?? 1})`;
}

function mutePaint(value: unknown): unknown {
  if (typeof value === 'string') return muteColor(value);
  if (Array.isArray(value)) return value.map(mutePaint);
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, mutePaint(item)]));
  return value;
}

const cache = new Map<string, Promise<MapStyle>>();

export function loadMapStyle(url: string): Promise<MapStyle> {
  let pending = cache.get(url);
  if (!pending) {
    pending = fetch(url).then((response) => {
      if (!response.ok) throw new Error(`map_style_${response.status}`);
      return response.json() as Promise<MapStyle>;
    });
    pending.catch(() => cache.delete(url));
    cache.set(url, pending);
  }
  return pending;
}
