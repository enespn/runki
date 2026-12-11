import { useMemo } from 'react';
import { Text, View } from 'react-native';

import { Card, Overline } from '@/components/ui';
import { useTheme } from '@/theme';

import { createStyles } from './HeroDistanceCard.styles';

type HeroDistanceCardProps = {
  /** meters */
  distance: number;
  runs: number;
};

export function HeroDistanceCard({ distance, runs }: HeroDistanceCardProps) {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

  return (
    <Card style={styles.card}>
      <Overline style={styles.overline}>Total distance</Overline>
      <View style={styles.row}>
        <Text style={styles.value}>{(distance / 1000).toFixed(1)}</Text>
        <Text style={styles.unit}>km</Text>
      </View>
      <Text style={styles.caption}>
        across {runs} {runs === 1 ? 'run' : 'runs'}
      </Text>
    </Card>
  );
}
