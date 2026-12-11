import { useEffect, useMemo, useRef, useState } from 'react';
import MapView, { Polyline } from 'react-native-maps';

import { MapPin } from '@/components/map';
import { ROUTE_LINE_SAMPLES } from '@/constants/map';
import { useMapAppearance } from '@/hooks/useMapAppearance';
import { useTheme } from '@/theme';
import type { Path } from '@/types';
import { progressFraction } from '@/utils/format';
import { buildGreatCirclePath, interpolateGreatCircle } from '@/utils/geo';

import { styles } from './RouteProgressMap.styles';

type RouteProgressMapProps = {
  path: Path;
  /** Extra padding (px) so the route is not hidden behind overlays. */
  topInset: number;
  bottomInset: number;
};

export function RouteProgressMap({ path, topInset, bottomInset }: RouteProgressMapProps) {
  const theme = useTheme();
  const appearance = useMapAppearance();
  const mapRef = useRef<MapView>(null);
  const [ready, setReady] = useState(false);

  const { start_lat, start_lng, end_lat, end_lng, completed_distance, total_distance } = path;

  const geometry = useMemo(() => {
    const start = { latitude: start_lat, longitude: start_lng };
    const end = { latitude: end_lat, longitude: end_lng };
    const fraction = progressFraction(completed_distance, total_distance);
    return {
      start,
      end,
      fraction,
      track: buildGreatCirclePath(start, end, ROUTE_LINE_SAMPLES),
      // Same function as the track, so the current marker sits exactly on the line.
      done:
        fraction > 0
          ? buildGreatCirclePath(start, end, Math.max(2, Math.ceil(ROUTE_LINE_SAMPLES * fraction)), fraction)
          : null,
      current: interpolateGreatCircle(start, end, fraction),
    };
  }, [start_lat, start_lng, end_lat, end_lng, completed_distance, total_distance]);

  useEffect(() => {
    if (!ready) return;
    mapRef.current?.fitToCoordinates([geometry.start, geometry.end], {
      edgePadding: { top: topInset + 40, bottom: bottomInset + 40, left: 56, right: 56 },
      animated: false,
    });
  }, [ready, geometry.start, geometry.end, topInset, bottomInset]);

  return (
    <MapView
      ref={mapRef}
      style={styles.map}
      onMapReady={() => setReady(true)}
      toolbarEnabled={false}
      {...appearance}
    >
      <Polyline coordinates={geometry.track} strokeColor={theme.colors.routeTrack} strokeWidth={3} />
      {geometry.done ? (
        <Polyline coordinates={geometry.done} strokeColor={theme.colors.routeProgress} strokeWidth={6} />
      ) : null}
      <MapPin coordinate={geometry.start} color={theme.colors.markerStart} zIndex={1} />
      <MapPin coordinate={geometry.end} color={theme.colors.markerEnd} zIndex={1} />
      {!path.completed ? (
        <MapPin coordinate={geometry.current} color={theme.colors.markerCurrent} pulsing zIndex={2} />
      ) : null}
    </MapView>
  );
}
