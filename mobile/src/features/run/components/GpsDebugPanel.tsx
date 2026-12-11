import { useMemo, useState } from 'react';
import { Pressable, Switch, Text, View } from 'react-native';

import { useTheme } from '@/theme';

import { normalizeStats } from '../logic/runSession';
import type { RunSession } from '../logic/types';
import { createStyles } from './GpsDebugPanel.styles';

type GpsDebugPanelProps = {
  session: RunSession;
  now: number;
  top: number;
  simulate: boolean;
  onSimulateChange: (value: boolean) => void;
};

/** Development-only GPS diagnostics (rendered only when `__DEV__`). Tap the header to expand. */
export function GpsDebugPanel({ session, now, top, simulate, onSimulateChange }: GpsDebugPanelProps) {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const [open, setOpen] = useState(false);
  const stats = normalizeStats(session.stats);
  const r = stats.rejected;
  const age = (at: number | null) => (at == null ? '-' : `${Math.max(0, (now - at) / 1000).toFixed(0)}s`);

  return (
    <Pressable style={[styles.root, { top }]} onPress={() => setOpen((v) => !v)}>
      <Text style={styles.header}>GPS DEBUG {open ? '[-]' : '[+]'}</Text>
      {open ? (
        <>
          <Text style={styles.line}>
            accuracy: {session.lastAccuracy != null ? `${session.lastAccuracy.toFixed(0)} m` : '-'}
          </Text>
          <Text style={styles.line}>
            received: {stats.received} | accepted: {stats.accepted}
          </Text>
          <Text style={styles.line}>
            rejected: acc {r.accuracy} / jump {r.jump} / jitter {r.jitter} / stale {r.stale} / paused{' '}
            {r.paused}
          </Text>
          <Text style={styles.line}>
            by source: task {stats.bySource.task} / watch {stats.bySource.watch} / sim {stats.bySource.sim}
          </Text>
          <Text style={styles.line}>
            duplicates: {stats.duplicates} | last source: {stats.lastSource ?? '-'} | mocked:{' '}
            {stats.lastMocked == null ? '-' : String(stats.lastMocked)}
          </Text>
          <Text style={styles.line}>
            fix age: {age(stats.lastFixTimestamp)} (device clock: {age(stats.lastReceivedAt)}) | moved:{' '}
            {age(stats.lastMovedAt)} ago
          </Text>
          <View style={styles.simRow}>
            <Text style={styles.line}>Simulate movement (3 m/s)</Text>
            <Switch value={simulate} onValueChange={onSimulateChange} />
          </View>
        </>
      ) : null}
    </Pressable>
  );
}
