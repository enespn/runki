import { useMemo } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Card, Icon, ProgressBar } from '@/components/ui';
import { useTheme } from '@/theme';
import type { Path } from '@/types';
import { formatKm, formatPercent, formatRouteLabels, progressFraction } from '@/utils/format';

import { createStyles } from './PathCard.styles';

type PathCardProps = {
  path: Path;
  onPress?: () => void;
  onStart?: () => void;
  onDelete?: () => void;
};

export function PathCard({ path, onPress, onStart, onDelete }: PathCardProps) {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const fraction = progressFraction(path.completed_distance, path.total_distance);
  const labels = formatRouteLabels(path.start_label, path.end_label);

  return (
    <Card onPress={onPress}>
      <View style={styles.header}>
        <View style={styles.titleBlock}>
          <Text style={styles.name} numberOfLines={1}>
            {path.name}
          </Text>
          {labels ? (
            <Text style={styles.labels} numberOfLines={1}>
              {labels}
            </Text>
          ) : null}
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Delete ${path.name}`}
          style={styles.deleteButton}
          hitSlop={8}
          onPress={onDelete}
        >
          <Icon name="trash-outline" size={18} color={theme.colors.textMuted} />
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Open ${path.name}`}
          style={styles.playButton}
          onPress={onStart}
        >
          <Icon name={path.completed ? "trophy" : "play"} size={20} color={theme.colors.onPrimary} />
        </Pressable>
      </View>

      <View style={styles.progress}>
        <ProgressBar progress={fraction} />
        <View style={styles.stats}>
          <View>
            <Text style={styles.statLabel}>Total distance</Text>
            <Text style={styles.statValue}>{formatKm(path.total_distance)}</Text>
          </View>
          <View>
            <Text style={styles.statLabel}>Completed</Text>
            <Text style={styles.percent}>{formatPercent(fraction)}</Text>
          </View>
        </View>
      </View>
    </Card>
  );
}
