import { useMemo } from 'react';
import { Keyboard, KeyboardAvoidingView, Platform, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/theme';
import type { LatLng } from '@/types';
import { formatCoordinate } from '@/utils/format';

import { CreatePathSheet } from '../components/CreatePathSheet';
import { LocationSearchField } from '../components/LocationSearchField';
import { MapPicker } from '../components/MapPicker';
import { PlaceResultsList } from '../components/PlaceResultsList';
import { useCreatePathForm } from '../hooks/useCreatePathForm';
import type { PickedPoint } from '../types';
import { createStyles } from './CreatePathScreen.styles';

// Approximate overlay heights, used only to pad the fitted route on the map.
const TOP_OVERLAY_HEIGHT = 150;
const BOTTOM_OVERLAY_HEIGHT = 320;

function displayLabel(point: PickedPoint | null): string | null {
  if (!point) return null;
  if (point.name) return point.name;
  if (point.resolving) return '';
  const { latitude, longitude } = point.coordinate;
  return `${formatCoordinate(latitude)}, ${formatCoordinate(longitude)}`;
}

export default function CreatePathScreen() {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const insets = useSafeAreaInsets();
  const form = useCreatePathForm();

  const showResults = form.search.enabled;

  const handleMapPress = (coordinate: LatLng) => {
    Keyboard.dismiss();
    form.handleMapPress(coordinate);
  };

  return (
    <View style={styles.root}>
      <MapPicker
        start={form.start}
        end={form.end}
        focus={form.focus}
        topInset={insets.top + TOP_OVERLAY_HEIGHT}
        bottomInset={BOTTOM_OVERLAY_HEIGHT}
        onPress={handleMapPress}
        onMarkerDragEnd={form.handleMarkerDragEnd}
      />

      <View style={[styles.top, { top: insets.top + theme.spacing.sm }]}>
        <LocationSearchField
          label="Start"
          placeholder="Where are you starting?"
          dotColor={theme.colors.markerStart}
          active={form.active === 'start'}
          query={form.query}
          valueLabel={displayLabel(form.start)}
          resolving={!!form.start?.resolving}
          onActivate={() => form.activate('start')}
          onChangeQuery={form.setQuery}
        />
        <LocationSearchField
          label="Destination"
          placeholder="Where are you running to?"
          dotColor={theme.colors.markerEnd}
          active={form.active === 'end'}
          query={form.query}
          valueLabel={displayLabel(form.end)}
          resolving={!!form.end?.resolving}
          onActivate={() => form.activate('end')}
          onChangeQuery={form.setQuery}
        />
        {showResults ? (
          <PlaceResultsList
            results={form.search.results}
            loading={form.search.loading}
            error={form.search.error}
            onSelect={(place) => {
              Keyboard.dismiss();
              form.selectPlace(place);
            }}
          />
        ) : null}
      </View>

      <KeyboardAvoidingView
        style={styles.bottom}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <CreatePathSheet
          name={form.name}
          distance={form.distance}
          hint={form.hint}
          error={form.submitError}
          canSubmit={form.canSubmit}
          submitting={form.submitting}
          onChangeName={form.setName}
          onSubmit={() => void form.submit()}
        />
      </KeyboardAvoidingView>
    </View>
  );
}
