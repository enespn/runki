import { useMemo } from 'react';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, Card, Icon, ProgressBar } from '@/components/ui';
import { useTheme } from '@/theme';
import type { Path } from '@/types';
import { formatDuration, formatKm, formatPace, formatPercent, progressFraction } from '@/utils/format';

import { MIN_SAVABLE_DISTANCE_M } from '../constants';
import type { SubmitState } from '../hooks/useRunFlow';
import type { RunSummary } from '../logic/types';
import { computeVirtualProgress } from '../logic/virtualProgress';
import { createStyles } from './RunSummaryView.styles';
import { RunStat } from './RunStat';

type RunSummaryViewProps = {
  pathBefore: Path;
  summary: RunSummary;
  submit: SubmitState | null;
  onRetry: () => void;
  onClose: () => void;
};

export function RunSummaryView({ pathBefore, summary, submit, onRetry, onClose }: RunSummaryViewProps) {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const insets = useSafeAreaInsets();

  const tooShort = submit?.status === 'tooShort';
  const pathAfter = submit?.status === 'submitted' ? submit.pathAfter : null;
  const estimate = computeVirtualProgress(pathBefore, summary.distance);

  const afterCompleted = pathAfter ? pathAfter.completed_distance : estimate.completedAfter;
  const movedMeters = Math.max(0, afterCompleted - pathBefore.completed_distance);
  const completed = pathAfter ? pathAfter.completed : estimate.completesRoute && submit?.status !== 'rejected';
  const fractionBefore = progressFraction(pathBefore.completed_distance, pathBefore.total_distance);
  const fractionAfter = progressFraction(afterCompleted, pathBefore.total_distance);
  const destination = pathBefore.end_label ?? 'your destination';

  const headline = tooShort ? 'Too short to save' : completed ? 'Route complete!' : 'Run complete';

  return (
    <View style={styles.root}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + theme.spacing.xxl, paddingBottom: insets.bottom + theme.spacing.xl },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <View style={[styles.badge, completed && !tooShort && styles.badgeDone]}>
            <Icon
              name={tooShort ? 'time-outline' : completed ? 'trophy' : 'checkmark'}
              size={32}
              color={completed && !tooShort ? theme.colors.onPrimary : theme.colors.primary}
            />
          </View>
          <Text style={styles.headline}>{headline}</Text>
          {completed && !tooShort ? (
            <Text style={styles.subline}>You reached {destination}. Amazing work!</Text>
          ) : null}
          {tooShort ? (
            <Text style={styles.subline}>
              Runs under {MIN_SAVABLE_DISTANCE_M} m are not saved. Go a little further next time.
            </Text>
          ) : null}
        </View>

        <Card style={styles.statsCard}>
          <RunStat size="hero" label="Distance" value={(summary.distance / 1000).toFixed(2)} unit="km" />
          <View style={styles.statRow}>
            <RunStat label="Time" value={formatDuration(summary.duration)} />
            <RunStat
              label="Avg pace"
              value={formatPace(summary.distance, summary.duration).replace(' /km', '')}
              unit="/km"
            />
          </View>
        </Card>

        {!tooShort ? (
          <Card style={styles.progressCard}>
            <Text style={styles.progressTitle}>
              {movedMeters > 0 && !completed
                ? `You moved ${formatKm(movedMeters, 1)} closer to ${destination}`
                : completed
                  ? `You covered the last ${formatKm(movedMeters, 1)}`
                  : 'Your progress is updated'}
            </Text>
            <ProgressBar progress={fractionAfter} />
            <Text style={styles.progressHint}>
              {formatPercent(fractionBefore)} → {formatPercent(fractionAfter)} · {formatKm(afterCompleted)} of{' '}
              {formatKm(pathBefore.total_distance)}
            </Text>
          </Card>
        ) : null}

        {submit?.status === 'submitting' ? (
          <View style={styles.statusRow}>
            <ActivityIndicator color={theme.colors.primary} />
            <Text style={styles.statusText}>Saving your run...</Text>
          </View>
        ) : null}
        {submit?.status === 'queued' ? (
          <Card style={styles.noticeCard}>
            <Text style={styles.noticeTitle}>Saved on your phone</Text>
            <Text style={styles.noticeText}>
              We could not reach the server ({submit.message}). Your run will sync automatically later.
            </Text>
          </Card>
        ) : null}
        {submit?.status === 'rejected' ? (
          <Card style={styles.noticeCard}>
            <Text style={styles.noticeTitle}>This run could not be counted</Text>
            <Text style={styles.noticeText}>{submit.message}</Text>
          </Card>
        ) : null}

        <View style={styles.actions}>
          {submit?.status === 'queued' ? <Button title="Try again" variant="secondary" onPress={onRetry} /> : null}
          {submit?.status !== 'submitting' ? (
            <Button title={tooShort ? 'Discard' : 'Done'} onPress={onClose} />
          ) : null}
        </View>
      </ScrollView>
    </View>
  );
}
