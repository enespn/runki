import * as Haptics from 'expo-haptics';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ROUTES, runHref } from '@/constants/routes';
import { Button, Card, EmptyState, Icon } from '@/components/ui';
import { PendingRunsBanner } from '@/features/run/components/PendingRunsBanner';
import { usePendingRuns } from '@/features/run/hooks/usePendingRuns';
import { useTheme } from '@/theme';
import { formatRouteLabels } from '@/utils/format';

import { PathStatsCard } from '../components/PathStatsCard';
import { RenamePathModal } from '../components/RenamePathModal';
import { RouteProgressMap } from '../components/RouteProgressMap';
import { RunItem } from '../components/RunItem';
import { usePath } from '../hooks/usePath';
import { usePathRuns } from '../hooks/usePathRuns';
import { createStyles } from './PathDetailScreen.styles';

export default function PathDetailScreen() {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ id: string }>();
  const id = Number(params.id);

  const { path, error, reload, rename, remove } = usePath(id);
  const runsState = usePathRuns(id);
  const [renaming, setRenaming] = useState(false);
  const { pending, retrying, retry } = usePendingRuns(id);

  // When a queued run gets synced, refresh the route and its history.
  const pendingCount = useRef(pending.length);
  useEffect(() => {
    if (pending.length < pendingCount.current) {
      reload();
      runsState.reload();
    }
    pendingCount.current = pending.length;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pending.length]);

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace(ROUTES.paths);
  };

  const confirmDelete = () => {
    if (!path) return;
    Alert.alert('Delete route', `"${path.name}" and its run history will be deleted. Continue?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          remove()
            .then(goBack)
            .catch((err: unknown) =>
              Alert.alert('Error', err instanceof Error ? err.message : 'Could not delete route.'),
            );
        },
      },
    ]);
  };

  const startRun = () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    router.push(runHref(id));
  };

  if (!Number.isFinite(id) || (error && !path)) {
    return (
      <View style={[styles.root, styles.center]}>
        <EmptyState
          icon="cloud-offline"
          title="Could not load route"
          message={error ?? 'Invalid route.'}
          actionLabel={Number.isFinite(id) ? 'Try again' : 'Go back'}
          onAction={Number.isFinite(id) ? reload : goBack}
        />
      </View>
    );
  }

  if (!path) {
    return (
      <View style={[styles.root, styles.center]}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    );
  }

  const labels = formatRouteLabels(path.start_label, path.end_label);
  const runs = runsState.runs;

  return (
    <View style={styles.root}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}>
        <View style={styles.mapWrap}>
          <RouteProgressMap path={path} topInset={insets.top + 44} bottomInset={32} />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back"
            style={[styles.backButton, { top: insets.top + 8 }]}
            onPress={goBack}
          >
            <Icon name="chevron-back" size={22} color={theme.colors.text} />
          </Pressable>
        </View>

        <View style={styles.sheet}>
          <View style={styles.titleRow}>
            <View style={styles.titleBody}>
              <Text style={styles.title} numberOfLines={2}>
                {path.name}
              </Text>
              {labels ? <Text style={styles.routeLabels}>{labels}</Text> : null}
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Rename"
              style={styles.iconButton}
              onPress={() => setRenaming(true)}
            >
              <Icon name="pencil" size={18} color={theme.colors.text} />
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Delete route"
              style={styles.iconButton}
              onPress={confirmDelete}
            >
              <Icon name="trash-outline" size={18} color={theme.colors.danger} />
            </Pressable>
          </View>

          <PathStatsCard path={path} runCount={runsState.error ? null : runs.length} />

          <PendingRunsBanner count={pending.length} retrying={retrying} onRetry={() => void retry()} />

          {!path.completed ? (
            <View style={styles.actionBlock}>
              <Button title="Start Run" icon="play" onPress={startRun} />
            </View>
          ) : null}

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Run history</Text>
            {runsState.loading && runs.length === 0 ? (
              <ActivityIndicator color={theme.colors.primary} />
            ) : runsState.error ? (
              <EmptyState
                icon="cloud-offline"
                title="Could not load runs"
                message={runsState.error}
                actionLabel="Try again"
                onAction={runsState.reload}
              />
            ) : runs.length === 0 ? (
              <Card>
                <EmptyState
                  icon="walk-outline"
                  title="No runs yet"
                  message="Your first run will show up here once you finish it."
                />
              </Card>
            ) : (
              <Card style={styles.runsCard}>
                {runs.map((run, index) => (
                  <RunItem key={run.id} run={run} showBorder={index < runs.length - 1} />
                ))}
              </Card>
            )}
          </View>
        </View>
      </ScrollView>

      {renaming ? (
        <RenamePathModal
          visible
          initialName={path.name}
          onSubmit={rename}
          onClose={() => setRenaming(false)}
        />
      ) : null}
    </View>
  );
}
