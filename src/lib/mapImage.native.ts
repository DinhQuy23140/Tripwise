import { StaticMapImageManager } from '@maplibre/maplibre-react-native';

import { mapStyles } from '@/theme/tokens';

import { MAP_IMAGE, MAP_IMAGE_TIMEOUT_MS, mapImageStyle, tripBounds } from './mapImageStyle';
import { loadMapStyle } from './mapStyle';
import type { LocaleCode, Trip } from './types';

/** PNG data URI of the whole trip on the light map, or null when the map cannot be drawn. */
export async function buildMapImage(trip: Trip, locale: LocaleCode): Promise<string | null> {
  const bounds = tripBounds(trip);
  if (!bounds) return null;
  try {
    const mapStyle = mapImageStyle(await loadMapStyle(mapStyles.light), trip, locale);
    const image = await Promise.race([
      StaticMapImageManager.createImage({ mapStyle, bounds, ...MAP_IMAGE, output: 'base64', logo: false }),
      new Promise<never>((_, reject) => setTimeout(() => reject(new Error('map_image_timeout')), MAP_IMAGE_TIMEOUT_MS)),
    ]);
    return image.startsWith('data:') ? image : `data:image/png;base64,${image}`;
  } catch {
    return null;
  }
}
