import { themeColors } from '../theme/tokens';
import { adaptMapStyle, sovereigntyLabels, type MapStyle } from './mapStyle';
import type { LocaleCode, Trip } from './types';

const colors = themeColors('light');
export const MAP_IMAGE = { width: 1000, height: 560 };
/** A map that never loads must not hold the export back. */
export const MAP_IMAGE_TIMEOUT_MS = 12_000;

/** West, south, east, north around every stop, with room for the labels. */
export function tripBounds(trip: Trip): [number, number, number, number] | null {
  const stops = trip.days.flatMap((day) => day.stops).filter((stop) => stop.lat != null && stop.lng != null && !stop.skipped);
  if (!stops.length) return null;
  const lngs = stops.map((stop) => stop.lng as number);
  const lats = stops.map((stop) => stop.lat as number);
  const [west, south, east, north] = [Math.min(...lngs), Math.min(...lats), Math.max(...lngs), Math.max(...lats)];
  const padLng = Math.max(0.01, (east - west) * 0.15);
  const padLat = Math.max(0.01, (north - south) * 0.15);
  return [west - padLng, south - padLat, east + padLng, north + padLat];
}

const feature = (geometry: unknown, properties: Record<string, unknown> = {}) => ({ type: 'Feature', properties, geometry });
const collection = (features: unknown[]) => ({ type: 'geojson', data: { type: 'FeatureCollection', features } });

/** The PDF picture draws everything in the style itself, because screen markers are not part of the map canvas. */
export function mapImageStyle(base: MapStyle, trip: Trip, locale: LocaleCode): MapStyle {
  const style = adaptMapStyle(base, locale);
  const order = trip.days.flatMap((day) => day.stops).filter((stop) => stop.lat != null && stop.lng != null && !stop.skipped);
  const text = (field: unknown, size: number, extra: Record<string, unknown> = {}) => ({
    'text-field': field,
    'text-font': ['Noto Sans Bold'],
    'text-size': size,
    'text-allow-overlap': true,
    ...extra,
  });
  return {
    ...style,
    sources: {
      ...style.sources,
      'trip-route': collection(
        trip.days
          .map((day) => day.legs.flatMap((leg) => leg.geometry))
          .filter((path) => path.length > 1)
          .map((coordinates) => feature({ type: 'LineString', coordinates })),
      ),
      'trip-stops': collection(order.map((stop, index) => feature({ type: 'Point', coordinates: [stop.lng, stop.lat] }, { label: String(index + 1) }))),
      'trip-islands': collection(sovereigntyLabels.map((item) => feature({ type: 'Point', coordinates: [item.lng, item.lat] }, { label: item.name }))),
    },
    layers: [
      ...style.layers,
      { id: 'trip-route', type: 'line', source: 'trip-route', paint: { 'line-color': colors.accent, 'line-width': 5 } },
      {
        id: 'trip-stops',
        type: 'circle',
        source: 'trip-stops',
        paint: { 'circle-radius': 13, 'circle-color': colors.accent, 'circle-stroke-width': 2, 'circle-stroke-color': colors.card },
      },
      { id: 'trip-stop-numbers', type: 'symbol', source: 'trip-stops', layout: text(['get', 'label'], 14), paint: { 'text-color': colors.card } },
      {
        id: 'trip-islands',
        type: 'symbol',
        source: 'trip-islands',
        layout: text(['get', 'label'], 14),
        paint: { 'text-color': colors.text, 'text-halo-color': colors.card, 'text-halo-width': 2 },
      },
    ],
  };
}
