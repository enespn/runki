import { useMemo } from 'react';
import { View } from 'react-native';

import { useTheme } from '@/theme';

import { createStyles } from './ProgressBar.styles';

type ProgressBarProps = {
  /** 0..1 */
  progress: number;
};

export function ProgressBar({ progress }: ProgressBarProps) {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const clamped = Math.min(1, Math.max(0, Number.isFinite(progress) ? progress : 0));

  return (
    <View
      style={styles.track}
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(clamped * 100) }}
    >
      <View style={[styles.fill, clamped >= 1 && styles.fillDone, { width: `${clamped * 100}%` }]} />
    </View>
  );
}
