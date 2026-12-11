import { useMemo } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';

import { Icon } from '@/components/ui';
import { useTheme } from '@/theme';
import type { Place } from '@/types';

import { createStyles } from './PlaceResultsList.styles';

type PlaceResultsListProps = {
  results: Place[];
  loading: boolean;
  error: string | null;
  onSelect: (place: Place) => void;
};

export function PlaceResultsList({ results, loading, error, onSelect }: PlaceResultsListProps) {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

  if (loading) {
    return (
      <View style={[styles.container, styles.status]}>
        <ActivityIndicator size="small" color={theme.colors.primary} />
        <Text style={styles.statusText}>Searching...</Text>
      </View>
    );
  }

  if (error || results.length === 0) {
    return (
      <View style={[styles.container, styles.status]}>
        <Icon
          name={error ? 'cloud-offline-outline' : 'search-outline'}
          size={20}
          color={theme.colors.textMuted}
        />
        <Text style={styles.statusText}>{error ?? 'No results found.'}</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        {results.map((place, index) => (
          <Pressable
            key={`${place.lat}:${place.lng}:${index}`}
            accessibilityRole="button"
            onPress={() => onSelect(place)}
            style={({ pressed }) => [
              styles.row,
              index < results.length - 1 && styles.rowBorder,
              pressed && styles.rowPressed,
            ]}
          >
            <Icon name="location-outline" size={20} color={theme.colors.primary} />
            <View style={styles.rowText}>
              <Text style={styles.name} numberOfLines={1}>
                {place.name}
              </Text>
              <Text style={styles.label} numberOfLines={1}>
                {place.label}
              </Text>
            </View>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}
