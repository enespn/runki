import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo } from 'react';
import { ActivityIndicator, Alert, BackHandler, View } from 'react-native';

import { EmptyState } from '@/components/ui';
import { pathDetailHref, ROUTES, runHref } from '@/constants/routes';
import { usePath } from '@/features/paths/hooks/usePath';
import { useTheme } from '@/theme';

import { CountdownView } from '../components/CountdownView';
import { RunActiveView } from '../components/RunActiveView';
import { RunReadyView } from '../components/RunReadyView';
import { RunSummaryView } from '../components/RunSummaryView';
import { useLocationPermissions } from '../hooks/useLocationPermissions';
import { useRunFlow } from '../hooks/useRunFlow';
import { createStyles } from './RunScreen.styles';

export default function RunScreen() {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const router = useRouter();
  const params = useLocalSearchParams<{ pathId: string }>();
  const pathId = Number(params.pathId);

  const { path, error, offline, reload } = usePath(pathId);
  const permissions = useLocationPermissions();
  const flow = useRunFlow(pathId);
  const { phase } = flow;

  const leave = useCallback(() => {
    if (router.canGoBack()) router.back();
    else router.replace(Number.isFinite(pathId) ? pathDetailHref(pathId) : ROUTES.paths);
  }, [router, pathId]);

  // Android back / system back: never leave an active run by accident.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (phase === 'countdown') {
        flow.cancelCountdown();
        return true;
      }
      if (phase === 'active') {
        Alert.alert('End run?', 'Your run is still going. Do you want to end it and save your progress?', [
          { text: 'Keep running', style: 'cancel' },
          { text: 'End run', style: 'destructive', onPress: () => void flow.finish() },
        ]);
        return true;
      }
      if (phase === 'summary' && flow.submit?.status === 'submitting') return true;
      return false;
    });
    return () => sub.remove();
  }, [phase, flow]);

  if (!Number.isFinite(pathId) || (error && !path)) {
    return (
      <View style={styles.center}>
        <EmptyState
          icon="cloud-offline"
          title="Could not load route"
          message={error ?? 'Invalid route.'}
          actionLabel={Number.isFinite(pathId) ? 'Try again' : 'Go back'}
          onAction={Number.isFinite(pathId) ? reload : leave}
        />
      </View>
    );
  }

  if (!path || phase === 'loading') {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    );
  }

  if (phase === 'countdown') {
    return <CountdownView value={flow.countdown} onCancel={flow.cancelCountdown} />;
  }

  if (phase === 'active' && flow.session) {
    return (
      <RunActiveView
        path={path}
        session={flow.session}
        now={flow.now}
        backgroundGranted={permissions.backgroundGranted}
        onPause={() => void flow.pause()}
        onResume={() => void flow.resume()}
        onFinish={() => void flow.finish()}
      />
    );
  }

  if (phase === 'summary' && flow.summary) {
    return (
      <RunSummaryView
        pathBefore={path}
        summary={flow.summary}
        submit={flow.submit}
        onRetry={flow.retrySubmit}
        onClose={leave}
      />
    );
  }

  return (
    <RunReadyView
      path={path}
      offline={offline}
      permissions={permissions}
      restorable={flow.restorable}
      onStart={flow.start}
      onClose={leave}
      onContinueRestorable={() => void flow.continueRestorable()}
      onFinishRestorable={() => void flow.finishRestorable()}
      onDiscardRestorable={() => void flow.discardRestorable()}
      onOpenOtherRun={(otherId) => router.replace(runHref(otherId))}
    />
  );
}
