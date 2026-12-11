import { useMemo } from 'react';
import { Text, View } from 'react-native';

import { Icon } from '@/components/ui';
import { useTheme } from '@/theme';
import type { Run } from '@/types';
import { formatDateTime, formatDuration, formatKm, formatPace } from '@/utils/format';

import { createStyles } from './RunItem.styles';

type RunItemProps = {
  run: Run;
  showBorder: boolean;
};

export function RunItem({ run, showBorder }: RunItemProps) {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

  return (
    <View style={[styles.row, showBorder && styles.border]}>
      <View style={styles.iconWrap}>
        <Icon name="walk" size={20} color={theme.colors.primary} />
      </View>
      <View style={styles.body}>
        <Text style={styles.date}>{formatDateTime(run.started_at)}</Text>
        <Text style={styles.meta}>
          {formatDuration(run.duration)} · {formatPace(run.distance, run.duration)}
        </Text>
      </View>
      <Text style={styles.distance}>{formatKm(run.distance, 2)}</Text>
    </View>
  );
}
