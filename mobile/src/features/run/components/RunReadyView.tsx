import { useMemo } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, Card, Icon, Overline, ProgressBar } from '@/components/ui';
import { useTheme } from '@/theme';
import type { Path } from '@/types';
import { formatKm, formatPercent, formatRouteLabels, progressFraction } from '@/utils/format';

import { useGpsAccuracy } from '../hooks/useGpsAccuracy';
import type { useLocationPermissions } from '../hooks/useLocationPermissions';
import type { RunSession } from '../logic/types';
import { GpsSignalBadge } from './GpsSignalBadge';
import { PermissionGate } from './PermissionGate';
import { createStyles } from './RunReadyView.styles';
import { ResumeRunCard } from './ResumeRunCard';

type RunReadyViewProps = {
  path: Path;
  /** The route came from the local cache: progress is the last synced value. */
  offline?: boolean;
  permissions: ReturnType<typeof useLocationPermissions>;
  restorable: RunSession | null;
  onStart: () => void;
  onClose: () => void;
  onContinueRestorable: () => void;
  onFinishRestorable: () => void;
  onDiscardRestorable: () => void;
  onOpenOtherRun: (pathId: number) => void;
};

export function RunReadyView({
  path,
  offline = false,
  permissions,
  restorable,
  onStart,
  onClose,
  onContinueRestorable,
  onFinishRestorable,
  onDiscardRestorable,
  onOpenOtherRun,
}: RunReadyViewProps) {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const insets = useSafeAreaInsets();
  const permitted = permissions.step === 'ready';
  const accuracy = useGpsAccuracy(permitted && !restorable);
  const fraction = progressFraction(path.completed_distance, path.total_distance);
  const labels = formatRouteLabels(path.start_label, path.end_label);

  return (
    <View style={styles.root}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: insets.top + theme.spacing.md,
            paddingBottom: insets.bottom + theme.spacing.xl,
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close"
          style={styles.close}
          onPress={onClose}
        >
          <Icon name="close" size={22} color={theme.colors.text} />
        </Pressable>

        <View style={styles.header}>
          <Overline style={styles.overline}>Ready to run</Overline>
          <Text style={styles.title} numberOfLines={2}>
            {path.name}
          </Text>
          {labels ? <Text style={styles.labels}>{labels}</Text> : null}
        </View>

        <Card style={styles.progressCard}>
          <Text style={styles.progressText}>
            {formatKm(path.completed_distance)}
            <Text style={styles.progressSuffix}> / {formatKm(path.total_distance)}</Text>
          </Text>
          <ProgressBar progress={fraction} />
          <Text style={styles.progressHint}>{formatPercent(fraction)} of your route completed</Text>
          {offline ? (
            <Text style={styles.progressHint}>Offline — showing last synced progress</Text>
          ) : null}
        </Card>

        {restorable ? (
          <ResumeRunCard
            session={restorable}
            sameRoute={restorable.pathId === path.id}
            onContinue={onContinueRestorable}
            onFinish={onFinishRestorable}
            onDiscard={onDiscardRestorable}
            onOpenOther={() => onOpenOtherRun(restorable.pathId)}
          />
        ) : permitted ? (
          <>
            <GpsSignalBadge accuracy={accuracy} />
            {!permissions.backgroundGranted ? (
              <Text style={styles.warning}>
                Background location is off. Keep the screen on while you run, or tracking may stop.
              </Text>
            ) : null}
            <Button title="Start" icon="play" onPress={onStart} style={styles.startButton} />
          </>
        ) : (
          <PermissionGate permissions={permissions} />
        )}
      </ScrollView>
    </View>
  );
}
