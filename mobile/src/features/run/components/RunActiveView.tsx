import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, Icon, Overline } from '@/components/ui';
import { useTheme } from '@/theme';
import type { Path } from '@/types';
import { formatDuration, formatPaceValue, formatPercent } from '@/utils/format';

import { getGpsHealth } from '../logic/gpsSignal';
import { averagePaceSecPerKm, currentPaceSecPerKm, getActiveSeconds } from '../logic/runSession';
import type { RunSession } from '../logic/types';
import { computeVirtualProgress } from '../logic/virtualProgress';
import { useSimulatedFixFeed } from '../hooks/useSimulatedFixFeed';
import { GpsDebugPanel } from './GpsDebugPanel';
import { GpsSignalBadge } from './GpsSignalBadge';
import { HoldToFinishButton } from './HoldToFinishButton';
import { createStyles } from './RunActiveView.styles';
import { RunStat } from './RunStat';
import { VirtualProgressMap, type MapMode } from './VirtualProgressMap';

const KEEP_AWAKE_TAG = 'runki-run';

type RunActiveViewProps = {
  path: Path;
  session: RunSession;
  now: number;
  backgroundGranted: boolean;
  onPause: () => void;
  onResume: () => void;
  onFinish: () => void;
};

export function RunActiveView({
  path,
  session,
  now,
  backgroundGranted,
  onPause,
  onResume,
  onFinish,
}: RunActiveViewProps) {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const insets = useSafeAreaInsets();
  const [mode, setMode] = useState<MapMode>('overview');
  const [keepAwake, setKeepAwake] = useState(!backgroundGranted);
  const [simulate, setSimulate] = useState(false);
  const stats = session.stats;
  useSimulatedFixFeed(__DEV__ && simulate && session.status === 'running', stats?.lastPosition ?? null);

  useEffect(() => {
    if (keepAwake) void activateKeepAwakeAsync(KEEP_AWAKE_TAG).catch(() => undefined);
    return () => {
      void deactivateKeepAwake(KEEP_AWAKE_TAG).catch(() => undefined);
    };
  }, [keepAwake]);

  const paused = session.status === 'paused';
  const seconds = getActiveSeconds(session, now);
  const currentPace = currentPaceSecPerKm(session, now);
  const progress = computeVirtualProgress(path, session.distance);
  const health = getGpsHealth(
    {
      accuracy: session.lastAccuracy,
      lastReceivedAt: stats?.lastReceivedAt ?? null,
      lastMovedAt: stats?.lastMovedAt ?? null,
      mocked: stats?.lastMocked ?? null,
      since: session.segmentStartedAt,
    },
    now,
    !paused,
  );

  return (
    <View style={styles.root}>
      <View style={styles.mapWrap}>
        <VirtualProgressMap path={path} runMeters={session.distance} mode={mode} />
        {__DEV__ ? (
          <GpsDebugPanel
            session={session}
            now={now}
            top={insets.top + theme.spacing.sm + 96}
            simulate={simulate}
            onSimulateChange={setSimulate}
          />
        ) : null}
        <View style={[styles.overlay, { top: insets.top + theme.spacing.sm }]}>
          <GpsSignalBadge accuracy={session.lastAccuracy} health={health} />
          <View style={styles.toggles}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={mode === 'follow' ? 'Show whole route' : 'Follow my position'}
              style={[styles.toggle, mode === 'follow' && styles.toggleOn]}
              onPress={() => setMode(mode === 'follow' ? 'overview' : 'follow')}
            >
              <Icon
                name={mode === 'follow' ? 'locate' : 'map-outline'}
                size={20}
                color={mode === 'follow' ? theme.colors.onPrimary : theme.colors.text}
              />
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Keep screen on"
              accessibilityState={{ selected: keepAwake }}
              style={[styles.toggle, keepAwake && styles.toggleOn]}
              onPress={() => setKeepAwake((v) => !v)}
            >
              <Icon
                name="sunny-outline"
                size={20}
                color={keepAwake ? theme.colors.onPrimary : theme.colors.text}
              />
            </Pressable>
          </View>
        </View>
        <View style={styles.progressChip}>
          <Text style={styles.progressChipText}>+{formatPercent(progress.runFraction)} of route</Text>
        </View>
      </View>

      <View style={[styles.panel, { paddingBottom: insets.bottom + theme.spacing.lg }]}>
        {paused ? <Overline style={styles.pausedTag}>Paused</Overline> : null}
        <RunStat size="hero" label="Distance" value={(session.distance / 1000).toFixed(2)} unit="km" />
        <View style={styles.statRow}>
          <RunStat label="Time" value={formatDuration(seconds)} />
          <RunStat label="Pace" value={formatPaceValue(currentPace)} unit="/km" />
          <RunStat
            label="Avg pace"
            value={formatPaceValue(averagePaceSecPerKm(session.distance, seconds))}
            unit="/km"
          />
        </View>
        {!backgroundGranted ? (
          <Text style={styles.note}>Background tracking is off. Keep the screen on while you run.</Text>
        ) : null}
        <View style={styles.controls}>
          {paused ? (
            <Button
              title="Resume"
              icon="play"
              onPress={onResume}
              fullWidth={false}
              style={styles.pauseButton}
            />
          ) : (
            <Button
              title="Pause"
              icon="pause"
              variant="secondary"
              onPress={onPause}
              fullWidth={false}
              style={styles.pauseButton}
            />
          )}
          <HoldToFinishButton onFinish={onFinish} />
        </View>
      </View>
    </View>
  );
}
