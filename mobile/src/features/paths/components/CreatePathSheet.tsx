import { useMemo } from 'react';
import { Text, View } from 'react-native';

import { Button, TextField } from '@/components/ui';
import { useTheme } from '@/theme';
import { formatKm } from '@/utils/format';

import { createStyles } from './CreatePathSheet.styles';

type CreatePathSheetProps = {
  name: string;
  distance: number | null;
  hint: string | null;
  error: string | null;
  canSubmit: boolean;
  submitting: boolean;
  onChangeName: (name: string) => void;
  onSubmit: () => void;
};

export function CreatePathSheet({
  name,
  distance,
  hint,
  error,
  canSubmit,
  submitting,
  onChangeName,
  onSubmit,
}: CreatePathSheetProps) {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

  return (
    <View style={styles.sheet}>
      <View style={styles.grabber} />
      {distance !== null ? (
        <View style={styles.distanceRow}>
          <Text style={styles.distance}>{formatKm(distance)}</Text>
          <Text style={styles.distanceLabel}>total distance (as the crow flies)</Text>
        </View>
      ) : null}
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
      {distance !== null ? (
        <TextField
          label="Route name"
          placeholder="e.g. Istanbul → Milan"
          value={name}
          onChangeText={onChangeName}
          maxLength={80}
        />
      ) : null}
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <Button
        title="Create Route"
        icon="flag"
        onPress={onSubmit}
        disabled={!canSubmit}
        loading={submitting}
      />
    </View>
  );
}
