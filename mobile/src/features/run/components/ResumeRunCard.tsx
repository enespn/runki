import { useMemo } from 'react';
import { Text, View } from 'react-native';

import { Button, Card } from '@/components/ui';
import { useTheme } from '@/theme';
import { formatDuration, formatKm } from '@/utils/format';

import { getActiveSeconds } from '../logic/runSession';
import type { RunSession } from '../logic/types';
import { createStyles } from './ResumeRunCard.styles';

type ResumeRunCardProps = {
  session: RunSession;
  /** Whether the interrupted run belongs to the route shown on this screen. */
  sameRoute: boolean;
  onContinue: () => void;
  onFinish: () => void;
  onDiscard: () => void;
  onOpenOther: () => void;
};

export function ResumeRunCard({
  session,
  sameRoute,
  onContinue,
  onFinish,
  onDiscard,
  onOpenOther,
}: ResumeRunCardProps) {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

  return (
    <Card style={styles.card}>
      <Text style={styles.title}>Resume your run?</Text>
      <Text style={styles.message}>
        {sameRoute
          ? `You have an unfinished run: ${formatKm(session.distance, 2)} in ${formatDuration(getActiveSeconds(session, session.updatedAt))}.`
          : 'You have an unfinished run on another route. Finish or discard it before starting a new one.'}
      </Text>
      <View style={styles.actions}>
        {sameRoute ? (
          <Button title="Resume run" icon="play" onPress={onContinue} />
        ) : (
          <Button title="Open that run" onPress={onOpenOther} />
        )}
        {sameRoute ? <Button title="Finish and save" variant="secondary" onPress={onFinish} /> : null}
        <Button title="Discard run" variant="ghost" onPress={onDiscard} />
      </View>
    </Card>
  );
}
