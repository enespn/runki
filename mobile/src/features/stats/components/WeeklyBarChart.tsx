import { useMemo } from 'react';
import { Text, View } from 'react-native';

import { Card } from '@/components/ui';
import { useTheme } from '@/theme';
import type { WeeklyBucket } from '@/types';
import { formatWeekLabel } from '@/utils/format';

import { buildChartBars } from '../logic/weeklyChart';
import { CHART_HEIGHT, createStyles } from './WeeklyBarChart.styles';

type WeeklyBarChartProps = {
  weekly: WeeklyBucket[];
};

/** Plain-View bar chart (no SVG dependency): the latest week is highlighted. */
export function WeeklyBarChart({ weekly }: WeeklyBarChartProps) {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const bars = useMemo(() => buildChartBars(weekly, CHART_HEIGHT), [weekly]);
  const latest = bars[bars.length - 1];

  return (
    <Card style={styles.card}>
      <View style={styles.header}>
        <Text style={styles.title}>Last 12 weeks</Text>
        {latest ? <Text style={styles.subtitle}>{(latest.distance / 1000).toFixed(1)} km this week</Text> : null}
      </View>
      <View style={styles.chart}>
        {bars.map((bar, i) => (
          <View key={bar.weekStart} style={styles.column}>
            <View style={styles.barArea}>
              <View style={[styles.bar, bar.isLatest && styles.barLatest, { height: bar.height }]} />
            </View>
            {/* Label every third week (and the latest) so the axis stays readable. */}
            <Text style={styles.axis} numberOfLines={1}>
              {i % 3 === 0 || bar.isLatest ? formatWeekLabel(bar.weekStart) : ''}
            </Text>
          </View>
        ))}
      </View>
    </Card>
  );
}
