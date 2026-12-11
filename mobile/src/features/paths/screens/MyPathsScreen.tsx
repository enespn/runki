import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import { ActivityIndicator, Alert, FlatList, Text, View } from 'react-native';

import { ROUTES, pathDetailHref } from '@/constants/routes';
import { EmptyState, Screen } from '@/components/ui';
import { useTheme } from '@/theme';
import type { Path } from '@/types';

import { PathCard } from '../components/PathCard';
import { usePaths } from '../hooks/usePaths';
import { createStyles } from './MyPathsScreen.styles';

export default function MyPathsScreen() {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const router = useRouter();
  const { paths, loading, error, reload, remove } = usePaths();

  const confirmDelete = (path: Path) => {
    Alert.alert('Delete route', `"${path.name}" and its run history will be deleted. Continue?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          remove(path.id).catch((err: unknown) =>
            Alert.alert('Error', err instanceof Error ? err.message : 'Could not delete route.'),
          );
        },
      },
    ]);
  };

  const openPath = (path: Path) =>
    router.push(pathDetailHref(path.id));

  const showInitialLoader = loading && paths.length === 0 && !error;

  return (
    <Screen>
      <Text style={styles.title}>My Routes</Text>

      {showInitialLoader ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
        </View>
      ) : error && paths.length === 0 ? (
        <View style={styles.center}>
          <EmptyState
            icon="cloud-offline"
            title="Could not load routes"
            message={error}
            actionLabel="Try again"
            onAction={reload}
          />
        </View>
      ) : (
        <FlatList
          data={paths}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          refreshing={loading}
          onRefresh={reload}
          ListEmptyComponent={
            <View style={styles.center}>
              <EmptyState
                icon="map-outline"
                title="No routes yet"
                message="Create your first route and run from one end of the world to the other."
                actionLabel="Create route"
                onAction={() => router.push(ROUTES.create)}
              />
            </View>
          }
          renderItem={({ item }) => (
            <PathCard
              path={item}
              onPress={() => openPath(item)}
              onStart={() => openPath(item)}
              onDelete={() => confirmDelete(item)}
            />
          )}
        />
      )}
    </Screen>
  );
}
