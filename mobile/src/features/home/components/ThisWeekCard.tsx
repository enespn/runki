import { useMemo } from 'react';
import { Text, View } from 'react-native';

import { Card, Icon, Overline } from '@/components/ui';
import { useTheme } from '@/theme';
import { formatKm } from '@/utils/format';

import { createStyles } from './ThisWeekCard.styles';

type ThisWeekCardProps = {
  /** meters */
  distance: number;
  runs: number;
  onPress: () => void;
};

export function ThisWeekCard({ distance, runs, onPress }: ThisWeekCardProps) {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

  return (
    <Card onPress={onPress}>
      <View style={styles.row}>
        <View style={styles.iconWrap}>
          <Icon name="calendar" size={22} color={theme.colors.primary} />
        </View>
        <View style={styles.body}>
          <Overline style={styles.label}>This week</Overline>
          <Text style={styles.value}>{formatKm(distance)}</Text>
        </View>
        <Text style={styles.runs}>
          {runs} {runs === 1 ? 'run' : 'runs'}
        </Text>
        <Icon name="chevron-forward" size={18} color={theme.colors.textMuted} />
      </View>
    </Card>
  );
}
