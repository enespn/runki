import { useEffect, useMemo, useRef } from 'react';
import MapView, { Polyline, type MapPressEvent } from 'react-native-maps';

import { MapPin } from '@/components/map';
import { DEFAULT_MAP_REGION, ROUTE_LINE_SAMPLES } from '@/constants/map';
import { useMapAppearance } from '@/hooks/useMapAppearance';
import { useTheme } from '@/theme';
import type { LatLng } from '@/types';
import { buildGreatCirclePath } from '@/utils/geo';

import type { MapFocus, PickedPoint, PickTarget } from '../types';
import { styles } from './MapPicker.styles';

type MapPickerProps = {
  start: PickedPoint | null;
  end: PickedPoint | null;
  focus: MapFocus | null;
  /** Space covered by overlays, so the fitted route stays visible. */
  topInset: number;
  bottomInset: number;
  onPress: (coordinate: LatLng) => void;
  onMarkerDragEnd: (target: PickTarget, coordinate: LatLng) => void;
};

export function MapPicker({
  start,
  end,
  focus,
  topInset,
  bottomInset,
  onPress,
  onMarkerDragEnd,
}: MapPickerProps) {
  const theme = useTheme();
  const appearance = useMapAppearance();
  const mapRef = useRef<MapView>(null);

  const startCoord = start?.coordinate ?? null;
  const endCoord = end?.coordinate ?? null;

  const line = useMemo(
    () => (startCoord && endCoord ? buildGreatCirclePath(startCoord, endCoord, ROUTE_LINE_SAMPLES) : null),
    [startCoord, endCoord],
  );

  useEffect(() => {
    if (!focus) return;
    mapRef.current?.animateToRegion(
      { ...focus.coordinate, latitudeDelta: 6, longitudeDelta: 6 },
      600,
    );
  }, [focus]);

  useEffect(() => {
    if (!startCoord || !endCoord) return;
    mapRef.current?.fitToCoordinates([startCoord, endCoord], {
      edgePadding: { top: topInset + 40, bottom: bottomInset + 40, left: 56, right: 56 },
      animated: true,
    });
  }, [startCoord, endCoord, topInset, bottomInset]);

  const handlePress = (event: MapPressEvent) => onPress(event.nativeEvent.coordinate);

  return (
    <MapView
      ref={mapRef}
      style={styles.map}
      initialRegion={DEFAULT_MAP_REGION}
      onPress={handlePress}
      toolbarEnabled={false}
      {...appearance}
    >
      {line ? (
        <Polyline coordinates={line} strokeColor={theme.colors.routeProgress} strokeWidth={4} />
      ) : null}
      {startCoord ? (
        <MapPin
          coordinate={startCoord}
          color={theme.colors.markerStart}
          draggable
          onDragEnd={(c) => onMarkerDragEnd('start', c)}
        />
      ) : null}
      {endCoord ? (
        <MapPin
          coordinate={endCoord}
          color={theme.colors.markerEnd}
          draggable
          onDragEnd={(c) => onMarkerDragEnd('end', c)}
        />
      ) : null}
    </MapView>
  );
}
