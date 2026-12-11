import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';

import { ROUTES, pathDetailHref } from '@/constants/routes';
import { Card, EmptyState, Icon, Overline, Screen } from '@/components/ui';
import { Avatar } from '@/features/auth/components/Avatar';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { usePaths } from '@/features/paths/hooks/usePaths';
import { useTheme } from '@/theme';
import type { Path } from '@/types';

import { useStats } from '@/features/stats/hooks/useStats';

import { ContinuePathCard } from '../components/ContinuePathCard';
import { ThisWeekCard } from '../components/ThisWeekCard';
import { createStyles } from './HomeScreen.styles';

function latestActivePath(paths: Path[]): Path | null {
  const active = paths.filter((p) => !p.completed);
  if (active.length === 0) return null;
  return active.reduce((a, b) => (new Date(b.updated_at) > new Date(a.updated_at) ? b : a));
}

export default function HomeScreen() {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const router = useRouter();
  const { paths, loading, error, reload } = usePaths();
  const { stats } = useStats();
  const { user } = useAuth();

  const activePath = useMemo(() => latestActivePath(paths), [paths]);
  const firstLoad = loading && paths.length === 0 && !error;
  const isEmpty = !loading && !error && paths.length === 0;

  const openPath = (path: Path) => router.push(pathDetailHref(path.id));

  return (
    <Screen scroll>
      <View style={styles.header}>
        <View>
          <Overline style={styles.greeting}>Welcome back</Overline>
          <Text style={styles.title}>Ready to run?</Text>
        </View>
        {user ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Open profile"
            onPress={() => router.push(ROUTES.profile)}
            style={({ pressed }) => pressed && styles.avatarPressed}
          >
            <Avatar user={user} size={44} />
          </Pressable>
        ) : null}
      </View>

      <View style={styles.actions}>
        {firstLoad ? <ActivityIndicator color={theme.colors.primary} /> : null}

        {error && paths.length === 0 ? (
          <EmptyState
            icon="cloud-offline"
            title="Could not load routes"
            message={error}
            actionLabel="Try again"
            onAction={reload}
          />
        ) : null}

        {isEmpty ? (
          <EmptyState
            icon="earth"
            title="Draw your first route"
            message="Pick two points on the map, like Istanbul and Milan. Wherever you run in the world, your kilometers move along that line."
            actionLabel="Create route"
            onAction={() => router.push(ROUTES.create)}
          />
        ) : null}

        {stats ? (
          <ThisWeekCard
            distance={stats.this_week.distance}
            runs={stats.this_week.runs}
            onPress={() => router.push(ROUTES.stats)}
          />
        ) : null}

        {activePath ? <ContinuePathCard path={activePath} onPress={() => openPath(activePath)} /> : null}

        {!isEmpty && !firstLoad && !(error && paths.length === 0) ? (
          <>
            <Card onPress={() => router.push(ROUTES.create)}>
              <View style={styles.cardRow}>
                <Icon name="add-circle" size={36} color={theme.colors.primary} />
                <View style={styles.cardText}>
                  <Text style={styles.cardTitle}>Create a new route</Text>
                  <Text style={styles.cardSubtitle}>Pick two points, run your dream route</Text>
                </View>
                <Icon name="chevron-forward" size={20} color={theme.colors.textMuted} />
              </View>
            </Card>

            <Card onPress={() => router.push(ROUTES.paths)}>
              <View style={styles.cardRow}>
                <Icon name="map" size={36} color={theme.colors.primary} />
                <View style={styles.cardText}>
                  <Text style={styles.cardTitle}>My Routes</Text>
                  <Text style={styles.cardSubtitle}>Track your progress</Text>
                </View>
                <Icon name="chevron-forward" size={20} color={theme.colors.textMuted} />
              </View>
            </Card>
          </>
        ) : null}
      </View>
    </Screen>
  );
}
