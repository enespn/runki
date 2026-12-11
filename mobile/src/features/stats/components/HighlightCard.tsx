import { useMemo } from 'react';
import { Text, View } from 'react-native';

import { Card, Icon, Overline, type IconName } from '@/components/ui';
import { useTheme } from '@/theme';

import { createStyles } from './HighlightCard.styles';

type HighlightCardProps = {
  icon: IconName;
  label: string;
  value: string;
  detail?: string | null;
  onPress?: () => void;
};

export function HighlightCard({ icon, label, value, detail, onPress }: HighlightCardProps) {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

  return (
    <Card onPress={onPress}>
      <View style={styles.row}>
        <View style={styles.iconWrap}>
          <Icon name={icon} size={22} color={theme.colors.primary} />
        </View>
        <View style={styles.body}>
          <Overline style={styles.label}>{label}</Overline>
          <Text style={styles.value}>{value}</Text>
          {detail ? (
            <Text style={styles.detail} numberOfLines={1}>
              {detail}
            </Text>
          ) : null}
        </View>
        {onPress ? <Icon name="chevron-forward" size={18} color={theme.colors.textMuted} /> : null}
      </View>
    </Card>
  );
}
