import { useMemo } from 'react';
import { Text, View } from 'react-native';

import { Card, Icon, ProgressBar } from '@/components/ui';
import { useTheme } from '@/theme';
import type { Path } from '@/types';
import { formatDate, formatKm, formatPercent, progressFraction } from '@/utils/format';

import { createStyles } from './PathStatsCard.styles';

type PathStatsCardProps = {
  path: Path;
  runCount: number | null;
};

export function PathStatsCard({ path, runCount }: PathStatsCardProps) {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const fraction = progressFraction(path.completed_distance, path.total_distance);
  const remaining = Math.max(0, path.total_distance - path.completed_distance);

  return (
    <Card style={styles.card}>
      <View style={styles.topRow}>
        <Text style={styles.big}>
          {formatKm(path.completed_distance)}
          <Text style={styles.bigSuffix}> / {formatKm(path.total_distance)}</Text>
        </Text>
        <Text style={styles.percent}>{formatPercent(fraction)}</Text>
      </View>

      <ProgressBar progress={fraction} />

      <View style={styles.grid}>
        <View style={styles.stat}>
          <Text style={styles.statLabel}>Remaining</Text>
          <Text style={styles.statValue}>{formatKm(remaining)}</Text>
        </View>
        <View style={styles.stat}>
          <Text style={styles.statLabel}>Runs</Text>
          <Text style={styles.statValue}>{runCount === null ? '-' : runCount}</Text>
        </View>
        <View style={styles.stat}>
          <Text style={styles.statLabel}>Created</Text>
          <Text style={styles.statValue}>{formatDate(path.created_at)}</Text>
        </View>
      </View>

      {path.completed ? (
        <View style={styles.badge}>
          <Icon name="trophy" size={28} color={theme.colors.primary} />
          <View style={styles.badgeBody}>
            <Text style={styles.badgeTitle}>Route completed!</Text>
            <Text style={styles.badgeText}>
              {path.completed_at ? `${formatDate(path.completed_at)} tarihinde bitirdin.` : 'Tebrikler!'}
            </Text>
          </View>
        </View>
      ) : null}
    </Card>
  );
}
