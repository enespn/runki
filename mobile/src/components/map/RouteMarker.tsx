import { useEffect, useMemo } from 'react';
import { View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { useTheme } from '@/theme';

import { createStyles } from './RouteMarker.styles';

type RouteMarkerProps = {
  color: string;
  /** Larger dot with an animated pulse ring (used for the virtual current position). */
  pulsing?: boolean;
};

/** Marker body rendered as a `Marker` child. Not a native Marker itself. */
export function RouteMarker({ color, pulsing = false }: RouteMarkerProps) {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const progress = useSharedValue(0);

  useEffect(() => {
    if (!pulsing) return;
    progress.value = withRepeat(withTiming(1, { duration: 1400, easing: Easing.out(Easing.ease) }), -1);
  }, [pulsing, progress]);

  const pulseStyle = useAnimatedStyle(() => ({
    opacity: 0.45 * (1 - progress.value),
    transform: [{ scale: 0.5 + progress.value * 0.5 }],
  }));

  return (
    <View style={styles.wrap}>
      <View style={[styles.halo, { backgroundColor: color }]} />
      {pulsing ? <Animated.View style={[styles.pulse, { backgroundColor: color }, pulseStyle]} /> : null}
      <View style={[styles.dot, pulsing && styles.dotLarge, { backgroundColor: color }]} />
    </View>
  );
}
