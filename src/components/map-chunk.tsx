import { Layer, Map, Marker, NavigationControl, Source, useMap, type MapRef } from '@vis.gl/react-maplibre';
import 'maplibre-gl/dist/maplibre-gl.css';
import { useEffect, useRef } from 'react';

import { useMapStyle } from '@/hooks/use-map-style';
import { usePalette } from '@/hooks/use-palette';
import { sovereigntyLabels } from '@/lib/mapStyle';
import { useSampledTrack, type Track } from '@/lib/track';
import { font, themeColors, webFontStack } from '@/theme/tokens';

import { VIETNAM_VIEW, stopBounds, stopsKey, type TripMapProps, type Vehicle } from './map-types';

const FIT = { padding: 56, maxZoom: 14 };

function VehicleMarker({ track, follow, pitch, color, outline }: { track: Track<Vehicle>; follow?: boolean; pitch: number; color: string; outline: string }) {
  const { current: map } = useMap();
  const vehicle = useSampledTrack(track, 60);
  useEffect(() => {
    if (follow && vehicle) map?.jumpTo({ center: [vehicle.lng, vehicle.lat], pitch });
  }, [follow, map, pitch, vehicle]);
  if (!vehicle) return null;
  return (
    <Marker longitude={vehicle.lng} latitude={vehicle.lat} style={{ zIndex: 3 }}>
      <svg width={34} height={34} viewBox="0 0 34 34" style={{ display: 'block', transform: `rotate(${vehicle.bearing ?? 0}deg)` }} aria-hidden>
        <circle cx={17} cy={17} r={15} fill={outline} />
        <path d="M17 6 25 26 17 21.5 9 26Z" fill={color} />
      </svg>
    </Marker>
  );
}

/** Loaded on demand. MapLibre itself is only ever imported dynamically, which keeps it out of the shared bundle. */
export default function TripMap({ stops, route, dark, vehicle, follow, pitch = 40, terrain, selectedId, onStopPress, onMapPress }: TripMapProps) {
  const mapRef = useRef<MapRef>(null);
  const { mode, colors } = usePalette();
  // The map can be dark at night while the app is light.
  const tone = (dark ? 'dark' : 'light') === mode ? colors : themeColors(dark ? 'dark' : 'light');
  const mapStyle = useMapStyle(dark, terrain);
  const key = stopsKey(stops);
  const fitted = useRef(key);

  useEffect(() => {
    if (follow || fitted.current === key || !stops.length) return;
    fitted.current = key;
    mapRef.current?.fitBounds(stopBounds(stops), { ...FIT, duration: 300 });
  }, [follow, key, stops]);

  return (
    <Map
      ref={mapRef}
      initialViewState={stops.length ? { bounds: stopBounds(stops), fitBoundsOptions: FIT, pitch } : { longitude: VIETNAM_VIEW.lng, latitude: VIETNAM_VIEW.lat, zoom: VIETNAM_VIEW.zoom, pitch }}
      style={{ width: '100%', height: '100%' }}
      mapStyle={mapStyle as never}
      onClick={(event) => onMapPress?.(event.lngLat.lat, event.lngLat.lng)}
    >
      <NavigationControl position="top-right" showCompass={false} />
      {route && route.length > 1 ? (
        <Source id="route" type="geojson" data={{ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: route } }}>
          <Layer id="route-line" type="line" layout={{ 'line-cap': 'round', 'line-join': 'round' }} paint={{ 'line-width': 5, 'line-color': tone.accent }} />
        </Source>
      ) : null}
      {stops.map((stop) => {
        const selected = stop.id === selectedId;
        return (
          <Marker key={stop.id} longitude={stop.lng} latitude={stop.lat} style={{ zIndex: selected ? 2 : 1 }}>
            <button
              type="button"
              aria-label={`${stop.number}. ${stop.name}`}
              title={stop.name}
              onClick={(event) => {
                event.stopPropagation();
                onStopPress?.(stop.id);
              }}
              style={{ all: 'unset', cursor: 'pointer', width: 44, height: 44, display: 'grid', placeItems: 'center' }}
            >
              <span
                style={{
                  width: selected ? 34 : 28,
                  height: selected ? 34 : 28,
                  borderRadius: '50%',
                  display: 'grid',
                  placeItems: 'center',
                  background: tone.accent,
                  color: tone.onAccent,
                  border: `2px solid ${tone.card}`,
                  boxShadow: '0 1px 4px rgba(0,0,0,.35)',
                  font: `700 ${font.size.sm}px ${webFontStack}`,
                }}
              >
                {stop.number}
              </span>
            </button>
          </Marker>
        );
      })}
      {sovereigntyLabels.map((island) => (
        <Marker key={island.id} longitude={island.lng} latitude={island.lat}>
          <div style={{ color: tone.text, font: `700 ${font.size.xs}px ${webFontStack}`, textShadow: `0 0 4px ${tone.card}, 0 0 4px ${tone.card}`, pointerEvents: 'none', whiteSpace: 'nowrap' }}>{island.name}</div>
        </Marker>
      ))}
      {vehicle ? <VehicleMarker track={vehicle} follow={follow} pitch={pitch} color={tone.accent} outline={tone.card} /> : null}
    </Map>
  );
}
