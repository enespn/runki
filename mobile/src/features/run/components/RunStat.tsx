import { useMemo } from 'react';
import { Text, View } from 'react-native';

import { Overline } from '@/components/ui';
import { useTheme } from '@/theme';

import { createStyles } from './RunStat.styles';

type RunStatProps = {
  label: string;
  value: string;
  unit?: string;
  size?: 'hero' | 'regular';
};

export function RunStat({ label, value, unit, size = 'regular' }: RunStatProps) {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const hero = size === 'hero';

  return (
    <View style={hero ? styles.heroWrap : styles.wrap}>
      <Overline style={styles.label}>{label}</Overline>
      <Text style={hero ? styles.heroValue : styles.value} numberOfLines={1} adjustsFontSizeToFit>
        {value}
        {unit ? <Text style={hero ? styles.heroUnit : styles.unit}> {unit}</Text> : null}
      </Text>
    </View>
  );
}
