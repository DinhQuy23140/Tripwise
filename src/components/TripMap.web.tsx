import { Suspense, lazy } from 'react';

import type { TripMapProps } from './map-types';
import { Skeleton } from './ui';

const LazyMap = lazy(() => import('./map-chunk'));

export default function TripMap(props: TripMapProps) {
  return (
    <Suspense fallback={<Skeleton height="100%" />}>
      <LazyMap {...props} />
    </Suspense>
  );
}

export type { MapStop } from './map-types';
