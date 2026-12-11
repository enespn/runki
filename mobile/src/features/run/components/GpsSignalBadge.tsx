import { useMemo } from 'react';
import { Text, View } from 'react-native';

import { useTheme } from '@/theme';

import { getSignalLevel, type GpsHealth, type GpsSignalLevel } from '../logic/gpsSignal';
import { createStyles } from './GpsSignalBadge.styles';

const LABELS: Record<GpsSignalLevel, string> = {
  searching: 'Searching GPS',
  weak: 'Weak GPS',
  good: 'Good GPS',
  excellent: 'Excellent GPS',
};

const BARS: Record<GpsSignalLevel, number> = { searching: 0, weak: 1, good: 2, excellent: 3 };

type GpsSignalBadgeProps = {
  /** Horizontal accuracy in meters, null while searching. */
  accuracy: number | null;
  /** Optional live health (stale / static / mocked position); overrides the accuracy-only level. */
  health?: GpsHealth;
};

const STATE_LABELS = {
  noFix: 'No recent fix',
  static: 'Position not changing',
  mocked: 'Mock location',
} as const;

export function GpsSignalBadge({ accuracy, health }: GpsSignalBadgeProps) {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const level = health?.level ?? getSignalLevel(accuracy);
  const label = health && health.state !== 'ok' ? STATE_LABELS[health.state] : LABELS[level];
  const warn = health != null && health.state !== 'ok';
  const color =
    level === 'excellent'
      ? theme.colors.success
      : level === 'good'
        ? theme.colors.warning
        : level === 'weak'
          ? theme.colors.danger
          : theme.colors.textMuted;

  return (
    <View style={styles.wrap}>
      <View style={styles.badge} accessibilityLabel={label}>
        <View style={styles.bars}>
          {[1, 2, 3].map((n) => (
            <View
              key={n}
              style={[
                styles.bar,
                { height: 4 + n * 4 },
                n <= BARS[level] ? { backgroundColor: warn ? theme.colors.warning : color } : styles.barOff,
              ]}
            />
          ))}
        </View>
        <Text style={styles.label}>{label}</Text>
      </View>
      {health?.hint ? <Text style={styles.hint}>{health.hint}</Text> : null}
    </View>
  );
}
