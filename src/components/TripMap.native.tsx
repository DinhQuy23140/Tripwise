import { Camera, GeoJSONSource, Layer, Map, Marker, type CameraRef } from '@maplibre/maplibre-react-native';
import { useEffect, useRef } from 'react';
import { Pressable, View } from 'react-native';

import { useMapStyle } from '@/hooks/use-map-style';
import { usePalette } from '@/hooks/use-palette';
import { sovereigntyLabels } from '@/lib/mapStyle';
import { useSampledTrack, type Track } from '@/lib/track';
import { themeColors } from '@/theme/tokens';

import { Icon } from './Icon';
import { VIETNAM_VIEW, stopBounds, stopsKey, type TripMapProps, type Vehicle } from './map-types';
import { Txt } from './ui';

const PADDING = { top: 56, right: 56, bottom: 56, left: 56 };
/** The camera glides between samples, so a few updates a second look smooth on mid-range phones. */
const CAMERA_RATE = 4;

function FollowCamera({ track, camera, pitch }: { track: Track<Vehicle>; camera: React.RefObject<CameraRef | null>; pitch: number }) {
  const vehicle = useSampledTrack(track, CAMERA_RATE);
  useEffect(() => {
    if (vehicle) camera.current?.easeTo({ center: [vehicle.lng, vehicle.lat], zoom: 13, pitch, duration: 1000 / CAMERA_RATE });
  }, [camera, pitch, vehicle]);
  return null;
}

function VehicleMarker({ track, color, outline }: { track: Track<Vehicle>; color: string; outline: string }) {
  const vehicle = useSampledTrack(track, 20);
  if (!vehicle) return null;
  return (
    <Marker id="vehicle" lngLat={[vehicle.lng, vehicle.lat]}>
      <View style={{ width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: outline, transform: [{ rotate: `${(vehicle.bearing ?? 0) - 45}deg` }] }}>
        <Icon name="navigate" size={22} color={color} />
      </View>
    </Marker>
  );
}

export default function TripMap({ stops, route, dark, vehicle, follow, pitch = 40, terrain, selectedId, onStopPress, onMapPress }: TripMapProps) {
  const mapStyle = useMapStyle(dark, terrain);
  const camera = useRef<CameraRef>(null);
  const { mode, colors } = usePalette();
  // The map can be dark at night while the app is light.
  const tone = (dark ? 'dark' : 'light') === mode ? colors : themeColors(dark ? 'dark' : 'light');
  const key = stopsKey(stops);
  const fitted = useRef(key);

  useEffect(() => {
    if (follow || fitted.current === key || !stops.length) return;
    fitted.current = key;
    camera.current?.fitBounds(stopBounds(stops), { padding: PADDING, duration: 300 });
  }, [follow, key, stops]);

  return (
    <Map
      style={{ flex: 1 }}
      mapStyle={mapStyle as never}
      onPress={(event) => {
        const lngLat = event.nativeEvent.lngLat;
        if (lngLat) onMapPress?.(lngLat[1], lngLat[0]);
      }}
    >
      <Camera ref={camera} initialViewState={stops.length ? { bounds: stopBounds(stops), padding: PADDING, pitch } : { center: [VIETNAM_VIEW.lng, VIETNAM_VIEW.lat], zoom: VIETNAM_VIEW.zoom, pitch }} />
      {route && route.length > 1 ? (
        <GeoJSONSource id="route" data={{ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: route } }}>
          <Layer id="route-line" type="line" layout={{ 'line-cap': 'round', 'line-join': 'round' }} paint={{ 'line-width': 5, 'line-color': tone.accent }} />
        </GeoJSONSource>
      ) : null}
      {stops.map((stop) => {
        const size = stop.id === selectedId ? 34 : 28;
        return (
          <Marker key={stop.id} id={stop.id} lngLat={[stop.lng, stop.lat]}>
            <Pressable accessibilityRole="button" accessibilityLabel={`${stop.number}. ${stop.name}`} onPress={() => onStopPress?.(stop.id)} style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }}>
              <View style={{ width: size, height: size, borderRadius: size / 2, borderWidth: 2, borderColor: tone.card, backgroundColor: tone.accent, alignItems: 'center', justifyContent: 'center' }}>
                <Txt size="xs" weight="700" color={tone.onAccent} allowFontScaling={false}>
                  {stop.number}
                </Txt>
              </View>
            </Pressable>
          </Marker>
        );
      })}
      {sovereigntyLabels.map((island) => (
        <Marker key={island.id} id={island.id} lngLat={[island.lng, island.lat]}>
          <Txt size="xs" weight="700" color={tone.text}>
            {island.name}
          </Txt>
        </Marker>
      ))}
      {vehicle && follow ? <FollowCamera track={vehicle} camera={camera} pitch={pitch} /> : null}
      {vehicle ? <VehicleMarker track={vehicle} color={tone.accent} outline={tone.card} /> : null}
    </Map>
  );
}
