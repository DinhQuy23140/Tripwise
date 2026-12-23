import { featureFilter } from '@maplibre/maplibre-gl-style-spec';

import { adaptMapStyle, sovereigntyLabels, type MapStyle } from '@/lib/mapStyle';

const base: MapStyle = {
  version: 8,
  sources: {},
  layers: [
    { id: 'sea', type: 'symbol', 'source-layer': 'water_name', filter: ['==', ['geometry-type'], 'Point'], layout: { 'text-field': ['get', 'name:latin'] } },
    { id: 'border', type: 'line', 'source-layer': 'boundary', filter: ['==', ['get', 'admin_level'], 2] },
    { id: 'ref', type: 'symbol', 'source-layer': 'transportation_name', layout: { 'text-field': ['to-string', ['get', 'ref']] } },
  ],
};

test('hides sea names and maritime borders, keeps lakes and land borders', () => {
  const style = adaptMapStyle(base, 'vi');
  const passes = (index: number, properties: Record<string, unknown>, type: 1 | 2) => {
    const x = 4096;
    const geometry = [[{ x, y: 4096 }, { x: x + 1, y: 4096 }]];
    return featureFilter(style.layers[index].filter as never).filter(
      { zoom: 5 } as never,
      { type, properties, geometry, id: 1 } as never,
      { z: 5, x: 0, y: 0 } as never,
    );
  };
  expect(passes(0, { class: 'sea' }, 1)).toBe(false);
  expect(passes(0, { class: 'lake' }, 1)).toBe(true);
  expect(passes(1, { admin_level: 2, maritime: 1 }, 2)).toBe(false);
  expect(passes(1, { admin_level: 2, maritime: 0 }, 2)).toBe(true);
});

test('labels follow the locale and road numbers stay unchanged', () => {
  expect(JSON.stringify(adaptMapStyle(base, 'ja').layers[0].layout)).toContain('name:ja');
  expect(adaptMapStyle(base, 'ja').layers[2].layout).toEqual(base.layers[2].layout);
  expect(sovereigntyLabels.map((label) => label.name)).toEqual(['Quần đảo Hoàng Sa', 'Quần đảo Trường Sa', 'Biển Đông']);
});

test('terrain adds an elevation source below the labels', () => {
  const style = adaptMapStyle(base, 'en', true);
  expect(style.sources).toHaveProperty('terrain-dem');
  expect(style.layers[0].id).toBe('terrain-hillshade');
});
