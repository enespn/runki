import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Card, EmptyState, Icon } from '@/components/ui';
import { pathDetailHref, ROUTES } from '@/constants/routes';
import { useTheme } from '@/theme';
import { formatDate, formatDurationCompact, formatKm, formatPaceLabel } from '@/utils/format';

import { HeroDistanceCard } from '../components/HeroDistanceCard';
import { HighlightCard } from '../components/HighlightCard';
import { StatCard } from '../components/StatCard';
import { WeeklyBarChart } from '../components/WeeklyBarChart';
import { useStats } from '../hooks/useStats';
import { createStyles } from './StatsScreen.styles';

export default function StatsScreen() {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const router = useRouter();
  const { stats, loading, error, reload } = useStats();

  if (!stats) {
    return (
      <SafeAreaView style={styles.root} edges={['top', 'left', 'right']}>
        <View style={styles.padded}>
          <Text style={styles.title}>Stats</Text>
        </View>
        <View style={styles.center}>
          {error ? (
            <EmptyState
              icon="cloud-offline"
              title="Could not load stats"
              message={error}
              actionLabel="Try again"
              onAction={reload}
            />
          ) : (
            <ActivityIndicator size="large" color={theme.colors.primary} />
          )}
        </View>
      </SafeAreaView>
    );
  }

  const { totals, this_week: week, longest_run: longest } = stats;

  return (
    <SafeAreaView style={styles.root} edges={['top', 'left', 'right']}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={loading} onRefresh={reload} tintColor={theme.colors.primary} />
        }
      >
        <Text style={styles.title}>Stats</Text>

        {error ? <Text style={styles.error}>Could not refresh: {error}</Text> : null}

        {totals.runs === 0 ? (
          <EmptyState
            icon="stats-chart"
            title="No runs yet"
            message="Finish your first run and your numbers will show up here."
            actionLabel="My routes"
            onAction={() => router.push(ROUTES.paths)}
          />
        ) : (
          <>
            <HeroDistanceCard distance={totals.distance} runs={totals.runs} />

            <View style={styles.grid}>
              <StatCard icon="footsteps" label="Runs" value={String(totals.runs)} />
              <StatCard icon="time" label="Total time" value={formatDurationCompact(totals.duration)} />
              <StatCard icon="flag" label="Routes completed" value={String(totals.paths_completed)} />
              <StatCard icon="map" label="Active routes" value={String(totals.paths_active)} />
              <StatCard icon="calendar" label={`This week · ${week.runs} ${week.runs === 1 ? 'run' : 'runs'}`} value={formatKm(week.distance)} />
              <StatCard
                icon="flame"
                label="Day streak"
                value={`${stats.current_streak_days} ${stats.current_streak_days === 1 ? 'day' : 'days'}`}
              />
            </View>

            {longest ? (
              <HighlightCard
                icon="trophy"
                label="Longest run"
                value={formatKm(longest.distance, 2)}
                detail={`${longest.path_name} · ${formatDate(longest.started_at)}`}
                onPress={() => router.push(pathDetailHref(longest.path_id))}
              />
            ) : null}
            <HighlightCard
              icon="speedometer"
              label="Best pace"
              value={formatPaceLabel(stats.best_pace_sec_per_km)}
              detail={stats.best_pace_sec_per_km == null ? 'Run at least 1 km to set a pace' : null}
            />

            <WeeklyBarChart weekly={stats.weekly} />
          </>
        )}

        <Card onPress={() => router.push(ROUTES.history)}>
          <View style={styles.linkRow}>
            <Icon name="list" size={24} color={theme.colors.primary} />
            <Text style={styles.linkText}>See all runs</Text>
            <Icon name="chevron-forward" size={20} color={theme.colors.textMuted} />
          </View>
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}
