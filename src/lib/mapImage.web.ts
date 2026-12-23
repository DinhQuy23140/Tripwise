import type { Map as MapLibreMap } from 'maplibre-gl';

import { mapStyles } from '@/theme/tokens';

import { MAP_IMAGE, MAP_IMAGE_TIMEOUT_MS, mapImageStyle, tripBounds } from './mapImageStyle';
import { loadMapStyle } from './mapStyle';
import type { LocaleCode, Trip } from './types';

/** PNG data URI of the whole trip on the light map, or null when the map cannot be drawn. */
export async function buildMapImage(trip: Trip, locale: LocaleCode): Promise<string | null> {
  const bounds = tripBounds(trip);
  if (!bounds) return null;
  const container = document.createElement('div');
  Object.assign(container.style, { position: 'fixed', left: '-10000px', top: '0', width: `${MAP_IMAGE.width}px`, height: `${MAP_IMAGE.height}px` });
  document.body.appendChild(container);
  let map: MapLibreMap | undefined;
  try {
    const { default: maplibregl } = await import('maplibre-gl');
    const style = mapImageStyle(await loadMapStyle(mapStyles.light), trip, locale);
    const drawn = new maplibregl.Map({
      container,
      style: style as never,
      bounds,
      fitBoundsOptions: { maxZoom: 14 },
      interactive: false,
      attributionControl: false,
      fadeDuration: 0,
      pixelRatio: 1,
      canvasContextAttributes: { preserveDrawingBuffer: true },
    });
    map = drawn;
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('map_image_timeout')), MAP_IMAGE_TIMEOUT_MS);
      drawn.once('idle', () => {
        clearTimeout(timer);
        resolve();
      });
    });
    return drawn.getCanvas().toDataURL('image/png');
  } catch {
    return null;
  } finally {
    map?.remove();
    container.remove();
  }
}
