import { useEffect, useState } from 'react';
import { Marker, type MapMarkerProps } from 'react-native-maps';

import type { LatLng } from '@/types';

import { RouteMarker } from './RouteMarker';

type MapPinProps = {
  coordinate: LatLng;
  color: string;
  pulsing?: boolean;
  draggable?: boolean;
  zIndex?: number;
  onDragEnd?: (coordinate: LatLng) => void;
};

/** Colored dot marker. View snapshots are only tracked while needed (performance on Android). */
export function MapPin({ coordinate, color, pulsing = false, draggable, zIndex, onDragEnd }: MapPinProps) {
  const [settled, setSettled] = useState(false);

  useEffect(() => {
    setSettled(false);
    const timer = setTimeout(() => setSettled(true), 600);
    return () => clearTimeout(timer);
  }, [color]);

  const handleDragEnd: MapMarkerProps['onDragEnd'] = (e) => onDragEnd?.(e.nativeEvent.coordinate);

  return (
    <Marker
      coordinate={coordinate}
      anchor={{ x: 0.5, y: 0.5 }}
      draggable={draggable}
      zIndex={zIndex}
      tracksViewChanges={pulsing || !settled}
      onDragEnd={handleDragEnd}
    >
      <RouteMarker color={color} pulsing={pulsing} />
    </Marker>
  );
}
