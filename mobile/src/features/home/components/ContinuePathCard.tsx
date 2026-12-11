import { useMemo } from 'react';
import { Text, View } from 'react-native';

import { Card, Icon, Overline } from '@/components/ui';
import { useTheme } from '@/theme';
import type { Path } from '@/types';
import { formatKm, formatPercent, formatRouteLabels, progressFraction } from '@/utils/format';

import { createStyles } from './ContinuePathCard.styles';

type ContinuePathCardProps = {
  path: Path;
  onPress: () => void;
};

export function ContinuePathCard({ path, onPress }: ContinuePathCardProps) {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const fraction = progressFraction(path.completed_distance, path.total_distance);
  const labels = formatRouteLabels(path.start_label, path.end_label);

  return (
    <Card onPress={onPress} style={styles.card}>
      <View>
        <Overline style={styles.overline}>Continue</Overline>
        <Text style={styles.name} numberOfLines={1}>
          {path.name}
        </Text>
        {labels ? (
          <Text style={styles.labels} numberOfLines={1}>
            {labels}
          </Text>
        ) : null}
      </View>
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${fraction * 100}%` }]} />
      </View>
      <View style={styles.row}>
        <Text style={styles.stat}>
          {formatKm(path.completed_distance)} / {formatKm(path.total_distance)} · {formatPercent(fraction)}
        </Text>
        <View style={styles.cta}>
          <Text style={styles.ctaText}>Open</Text>
          <Icon name="arrow-forward" size={18} color={theme.colors.onPrimary} />
        </View>
      </View>
    </Card>
  );
}
