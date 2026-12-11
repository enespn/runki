import { useMemo } from 'react';
import { Text, View } from 'react-native';

import { Card, Icon, type IconName } from '@/components/ui';
import { useTheme } from '@/theme';

import { createStyles } from './StatCard.styles';

type StatCardProps = {
  icon: IconName;
  label: string;
  value: string;
};

export function StatCard({ icon, label, value }: StatCardProps) {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

  return (
    <Card style={styles.card}>
      <View style={styles.iconWrap}>
        <Icon name={icon} size={18} color={theme.colors.primary} />
      </View>
      <Text style={styles.value} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
      <Text style={styles.label}>{label}</Text>
    </Card>
  );
}
