import { useMemo } from 'react';
import { Text, View } from 'react-native';

import { Button, Card, Icon } from '@/components/ui';
import { useTheme } from '@/theme';

import { createStyles } from './PendingRunsBanner.styles';

type PendingRunsBannerProps = {
  count: number;
  retrying: boolean;
  onRetry: () => void;
};

export function PendingRunsBanner({ count, retrying, onRetry }: PendingRunsBannerProps) {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  if (count <= 0) return null;

  return (
    <Card style={styles.card}>
      <View style={styles.row}>
        <Icon name="cloud-upload-outline" size={22} color={theme.colors.warning} />
        <View style={styles.body}>
          <Text style={styles.title}>
            {count} {count === 1 ? 'run' : 'runs'} waiting to sync
          </Text>
          <Text style={styles.message}>Saved on your phone. It will sync automatically.</Text>
        </View>
      </View>
      <Button title="Retry" variant="secondary" loading={retrying} onPress={onRetry} />
    </Card>
  );
}
