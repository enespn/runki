import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import { ActivityIndicator, FlatList, Pressable, Text, View } from 'react-native';

import { EmptyState, Icon, Screen } from '@/components/ui';
import { pathDetailHref, ROUTES } from '@/constants/routes';
import { useTheme } from '@/theme';

import { HistoryRunRow } from '../components/HistoryRunRow';
import { useRunHistory } from '../hooks/useRunHistory';
import { createStyles } from './RunHistoryScreen.styles';

export default function RunHistoryScreen() {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const router = useRouter();
  const { runs, loading, loadingMore, error, hasMore, refresh, loadMore } = useRunHistory();

  const firstLoad = loading && runs.length === 0 && !error;
  const leave = () => (router.canGoBack() ? router.back() : router.replace(ROUTES.stats));

  return (
    <Screen>
      <View style={styles.header}>
        <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={leave} hitSlop={12}>
          <Icon name="chevron-back" size={26} color={theme.colors.text} />
        </Pressable>
        <Text style={styles.title}>Activity</Text>
      </View>

      {firstLoad ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
        </View>
      ) : error && runs.length === 0 ? (
        <View style={styles.center}>
          <EmptyState
            icon="cloud-offline"
            title="Could not load runs"
            message={error}
            actionLabel="Try again"
            onAction={refresh}
          />
        </View>
      ) : (
        <FlatList
          data={runs}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          refreshing={loading}
          onRefresh={refresh}
          onEndReached={hasMore ? loadMore : undefined}
          onEndReachedThreshold={0.4}
          ListEmptyComponent={
            <View style={styles.center}>
              <EmptyState
                icon="footsteps"
                title="No runs yet"
                message="Your finished runs will show up here."
                actionLabel="My routes"
                onAction={() => router.push(ROUTES.paths)}
              />
            </View>
          }
          ListFooterComponent={
            loadingMore ? (
              <ActivityIndicator style={styles.footer} color={theme.colors.primary} />
            ) : error && runs.length > 0 ? (
              <Pressable onPress={loadMore} style={styles.footer}>
                <Text style={styles.retry}>Could not load more. Tap to retry.</Text>
              </Pressable>
            ) : null
          }
          renderItem={({ item }) => (
            <HistoryRunRow run={item} onPress={() => router.push(pathDetailHref(item.path_id))} />
          )}
        />
      )}
    </Screen>
  );
}
