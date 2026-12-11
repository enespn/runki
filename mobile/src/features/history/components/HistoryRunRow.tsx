import { useMemo } from 'react';
import { Text, View } from 'react-native';

import { Card, Icon, Overline } from '@/components/ui';
import { useTheme } from '@/theme';
import type { RunWithPath } from '@/types';
import { formatDateTime, formatDuration, formatKm, formatPace } from '@/utils/format';

import { createStyles } from './HistoryRunRow.styles';

type HistoryRunRowProps = {
  run: RunWithPath;
  onPress: () => void;
};

export function HistoryRunRow({ run, onPress }: HistoryRunRowProps) {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const title = run.path_end_label ? `${run.path_name} → ${run.path_end_label}` : run.path_name;

  return (
    <Card onPress={onPress}>
      <View style={styles.row}>
        <View style={styles.body}>
          <Overline style={styles.date}>{formatDateTime(run.started_at)}</Overline>
          <Text style={styles.title} numberOfLines={1}>
            {title}
          </Text>
          <Text style={styles.meta}>
            {formatDuration(run.duration)} · {formatPace(run.distance, run.duration)}
          </Text>
        </View>
        <Text style={styles.distance}>{formatKm(run.distance, 2)}</Text>
        <Icon name="chevron-forward" size={18} color={theme.colors.textMuted} />
      </View>
    </Card>
  );
}
