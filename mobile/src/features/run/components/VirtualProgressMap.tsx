import { useEffect, useMemo, useRef, useState } from 'react';
import MapView, { Polyline } from 'react-native-maps';

import { MapPin } from '@/components/map';
import { ROUTE_LINE_SAMPLES } from '@/constants/map';
import { useMapAppearance } from '@/hooks/useMapAppearance';
import { useTheme } from '@/theme';
import type { LatLng, Path } from '@/types';
import { buildGreatCirclePath, interpolateGreatCircle } from '@/utils/geo';

import { computeVirtualProgress } from '../logic/virtualProgress';
import { styles } from './VirtualProgressMap.styles';

export type MapMode = 'overview' | 'follow';

type VirtualProgressMapProps = {
  path: Path;
  /** Real meters covered in the current run. */
  runMeters: number;
  mode: MapMode;
};

const SEGMENT_SAMPLES = 24;

function segment(start: LatLng, end: LatLng, from: number, to: number): LatLng[] | null {
  if (!(to > from)) return null;
  const points: LatLng[] = [];
  for (let i = 0; i <= SEGMENT_SAMPLES; i += 1) {
    points.push(interpolateGreatCircle(start, end, from + ((to - from) * i) / SEGMENT_SAMPLES));
  }
  return points;
}

/** Route line with the previously completed part, this run's part, and a live virtual marker. */
export function VirtualProgressMap({ path, runMeters, mode }: VirtualProgressMapProps) {
  const theme = useTheme();
  const appearance = useMapAppearance();
  const mapRef = useRef<MapView>(null);
  const [ready, setReady] = useState(false);

  const { start_lat, start_lng, end_lat, end_lng, completed_distance, total_distance } = path;

  const base = useMemo(() => {
    const start = { latitude: start_lat, longitude: start_lng };
    const end = { latitude: end_lat, longitude: end_lng };
    const extent = Math.max(Math.abs(end_lat - start_lat), Math.abs(end_lng - start_lng));
    return { start, end, track: buildGreatCirclePath(start, end, ROUTE_LINE_SAMPLES), extent };
  }, [start_lat, start_lng, end_lat, end_lng]);

  const progress = useMemo(
    () => computeVirtualProgress({ completed_distance, total_distance }, runMeters),
    [completed_distance, total_distance, runMeters],
  );

  const before = useMemo(
    () => segment(base.start, base.end, 0, progress.fractionBefore),
    [base, progress.fractionBefore],
  );
  const added = progress.fractionAfter - progress.fractionBefore;
  const current = interpolateGreatCircle(base.start, base.end, progress.fractionAfter);
  const runPart = segment(
    base.start,
    base.end,
    progress.fractionBefore,
    progress.fractionBefore + (added > 0 ? Math.max(added, 1e-6) : 0),
  );

  useEffect(() => {
    if (!ready || mode !== 'overview') return;
    mapRef.current?.fitToCoordinates([base.start, base.end], {
      edgePadding: { top: 72, bottom: 48, left: 56, right: 56 },
      animated: true,
    });
  }, [ready, mode, base]);

  const followDelta = Math.max(0.01, base.extent * 0.08);
  useEffect(() => {
    if (!ready || mode !== 'follow') return;
    mapRef.current?.animateToRegion(
      {
        latitude: current.latitude,
        longitude: current.longitude,
        latitudeDelta: followDelta,
        longitudeDelta: followDelta,
      },
      700,
    );
  }, [ready, mode, current.latitude, current.longitude, followDelta]);

  return (
    <MapView
      ref={mapRef}
      style={styles.map}
      onMapReady={() => setReady(true)}
      toolbarEnabled={false}
      {...appearance}
    >
      <Polyline coordinates={base.track} strokeColor={theme.colors.routeTrack} strokeWidth={3} />
      {before ? <Polyline coordinates={before} strokeColor={theme.colors.routeProgress} strokeWidth={6} /> : null}
      {runPart ? <Polyline coordinates={runPart} strokeColor={theme.colors.routeRun} strokeWidth={7} /> : null}
      <MapPin coordinate={base.start} color={theme.colors.markerStart} zIndex={1} />
      <MapPin coordinate={base.end} color={theme.colors.markerEnd} zIndex={1} />
      <MapPin coordinate={current} color={theme.colors.markerCurrent} pulsing zIndex={2} />
    </MapView>
  );
}
