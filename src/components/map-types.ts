export type MapStop = { id: string; lat: number; lng: number; name: string };

/** First view of a trip without places: all of Vietnam with both archipelagos and their names, even on a phone. */
export const VIETNAM_VIEW = { lng: 110.3, lat: 13.5, zoom: 4.1 };

export type TripMapProps = {
  stops: MapStop[];
  route?: [number, number][];
  dark: boolean;
  vehicle?: { lat: number; lng: number; bearing?: number } | null;
  follow?: boolean;
  pitch?: number;
  terrain?: boolean;
  onMapPress?: (lat: number, lng: number) => void;
};
