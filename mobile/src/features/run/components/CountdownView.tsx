import { useMemo } from 'react';
import { Text, View } from 'react-native';

import { Button, Overline } from '@/components/ui';
import { useTheme } from '@/theme';

import { createStyles } from './CountdownView.styles';

type CountdownViewProps = {
  value: number;
  onCancel: () => void;
};

export function CountdownView({ value, onCancel }: CountdownViewProps) {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

  return (
    <View style={styles.root}>
      <Overline style={styles.label}>Get ready</Overline>
      <Text style={styles.number}>{value > 0 ? value : 'GO'}</Text>
      <View style={styles.cancel}>
        <Button title="Cancel" variant="ghost" onPress={onCancel} />
      </View>
    </View>
  );
}
