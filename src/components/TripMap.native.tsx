import { Camera, GeoJSONSource, Layer, Map, Marker } from '@maplibre/maplibre-react-native';
import { Text, View } from 'react-native';

import { useMapStyle } from '@/hooks/use-map-style';
import { usePalette } from '@/hooks/use-palette';
import { sovereigntyLabels } from '@/lib/mapStyle';

import { VIETNAM_VIEW, type TripMapProps } from './map-types';

export default function TripMap({ stops, route, dark, vehicle, follow, pitch = 40, terrain, onMapPress }: TripMapProps) {
  const mapStyle = useMapStyle(dark, terrain);
  const { colors } = usePalette();
  const center = vehicle ?? stops[0] ?? VIETNAM_VIEW;
  return (
    <Map
      style={{ flex: 1 }}
      mapStyle={mapStyle as never}
      onPress={(event) => {
        const lngLat = event.nativeEvent.lngLat;
        if (lngLat) onMapPress?.(lngLat[1], lngLat[0]);
      }}
    >
      <Camera
        initialViewState={{ center: [center.lng, center.lat], zoom: follow ? 13 : stops.length ? 11 : VIETNAM_VIEW.zoom, pitch }}
        center={follow ? [center.lng, center.lat] : undefined}
        pitch={pitch}
        bearing={vehicle?.bearing}
        duration={follow ? 400 : 0}
      />
      {route && route.length > 1 ? (
        <GeoJSONSource
          id="route"
          data={{
            type: 'Feature',
            properties: {},
            geometry: { type: 'LineString', coordinates: route },
          }}
        >
          <Layer id="route-line" type="line" paint={{ 'line-width': 4, 'line-color': colors.primary }} />
        </GeoJSONSource>
      ) : null}
      {stops.map((stop) => (
        <Marker key={stop.id} id={stop.id} lngLat={[stop.lng, stop.lat]}>
          <View style={{ backgroundColor: colors.surface, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 8 }}>
            <Text style={{ color: colors.textPrimary, fontSize: 12 }}>{stop.name}</Text>
          </View>
        </Marker>
      ))}
      {sovereigntyLabels.map((island) => (
        <Marker key={island.id} id={island.id} lngLat={[island.lng, island.lat]}>
          <Text style={{ color: colors.textPrimary, fontWeight: '700', fontSize: 12 }}>{island.name}</Text>
        </Marker>
      ))}
      {vehicle ? (
        <Marker id="vehicle" lngLat={[vehicle.lng, vehicle.lat]}>
          <Text style={{ transform: [{ rotate: `${vehicle.bearing ?? 0}deg` }], fontSize: 18 }}>➤</Text>
        </Marker>
      ) : null}
    </Map>
  );
}
