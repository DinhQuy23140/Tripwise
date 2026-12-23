import { Layer, Map, Marker, Source, type MapRef } from '@vis.gl/react-maplibre';
import 'maplibre-gl/dist/maplibre-gl.css';
import { useEffect, useRef } from 'react';

import { useMapStyle } from '@/hooks/use-map-style';
import { sovereigntyLabels } from '@/lib/mapStyle';

import { VIETNAM_VIEW, type TripMapProps } from './map-types';

/** Loaded on demand. MapLibre itself is only ever imported dynamically, which keeps it out of the shared bundle. */
export default function TripMap({ stops, route, dark, vehicle, follow, pitch = 40, terrain, onMapPress }: TripMapProps) {
  const mapRef = useRef<MapRef>(null);
  const center = vehicle ?? stops[0] ?? VIETNAM_VIEW;
  const vehicleLng = vehicle?.lng;
  const vehicleLat = vehicle?.lat;

  useEffect(() => {
    if (!follow || vehicleLng == null || vehicleLat == null) return;
    mapRef.current?.jumpTo({ center: [vehicleLng, vehicleLat], pitch });
  }, [follow, pitch, vehicleLat, vehicleLng]);
  const mapStyle = useMapStyle(dark, terrain);

  return (
    <Map
      ref={mapRef}
      initialViewState={{
        longitude: center.lng,
        latitude: center.lat,
        zoom: follow ? 13 : stops.length ? 11 : VIETNAM_VIEW.zoom,
        pitch,
      }}
      style={{ width: '100%', height: '100%' }}
      mapStyle={mapStyle as never}
      onClick={(event) => onMapPress?.(event.lngLat.lat, event.lngLat.lng)}
    >
      {route && route.length > 1 ? (
        <Source
          id="route"
          type="geojson"
          data={{
            type: 'Feature',
            properties: {},
            geometry: { type: 'LineString', coordinates: route },
          }}
        >
          <Layer id="route-line" type="line" paint={{ 'line-width': 4, 'line-color': dark ? '#2DD4BF' : '#0F766E' }} />
        </Source>
      ) : null}
      {stops.map((stop) => (
        <Marker key={stop.id} longitude={stop.lng} latitude={stop.lat}>
          <div style={{ background: dark ? '#203631' : '#FFFFFF', color: dark ? '#E7F2EF' : '#16302C', padding: '2px 6px', borderRadius: 8, fontSize: 12 }}>
            {stop.name}
          </div>
        </Marker>
      ))}
      {sovereigntyLabels.map((island) => (
        <Marker key={island.id} longitude={island.lng} latitude={island.lat}>
          <div style={{ color: dark ? '#E7F2EF' : '#16302C', fontWeight: 700, fontSize: 12, textShadow: dark ? '0 0 4px #000' : '0 0 4px #fff', pointerEvents: 'none', whiteSpace: 'nowrap' }}>{island.name}</div>
        </Marker>
      ))}
      {vehicle ? (
        <Marker longitude={vehicle.lng} latitude={vehicle.lat} color="#C2410C">
          <div style={{ transform: `rotate(${vehicle.bearing ?? 0}deg)`, fontSize: 18 }}>➤</div>
        </Marker>
      ) : null}
    </Map>
  );
}
