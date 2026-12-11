import { useRouter } from 'expo-router';
import { useCallback, useMemo, useRef, useState } from 'react';

import { pathDetailHref } from '@/constants/routes';
import { useApi } from '@/hooks/useApi';
import { ApiError } from '@/services/api';
import type { LatLng, Place } from '@/types';
import { haversineMeters } from '@/utils/geo';

import type { MapFocus, PickedPoint, PickTarget } from '../types';
import { usePlaceSearch } from './usePlaceSearch';

const MIN_DISTANCE_M = 100;

const other = (t: PickTarget): PickTarget => (t === 'start' ? 'end' : 'start');

export function useCreatePathForm() {
  const api = useApi();
  const router = useRouter();

  const [points, setPoints] = useState<Record<PickTarget, PickedPoint | null>>({
    start: null,
    end: null,
  });
  const [active, setActive] = useState<PickTarget>('start');
  const [query, setQuery] = useState('');
  const [customName, setCustomName] = useState<string | null>(null);
  const [focus, setFocus] = useState<MapFocus | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const requestSeq = useRef<Record<PickTarget, number>>({ start: 0, end: 0 });

  const search = usePlaceSearch(query);

  const advance = useCallback(
    (target: PickTarget, otherPoint: PickedPoint | null) => {
      setQuery('');
      if (!otherPoint) setActive(other(target));
    },
    [],
  );

  /** Sets a point from a map tap / marker drag; labels it through reverse geocoding. */
  const setPointFromMap = useCallback(
    (target: PickTarget, coordinate: LatLng, options: { advance: boolean }) => {
      const seq = ++requestSeq.current[target];
      if (options.advance) advance(target, points[other(target)]);
      setPoints((prev) => ({ ...prev, [target]: { coordinate, name: null, resolving: true } }));
      api.geocode
        .reverse(coordinate.latitude, coordinate.longitude)
        .then((place) => place?.name ?? null)
        .catch(() => null)
        .then((name) => {
          if (requestSeq.current[target] !== seq) return;
          setPoints((prev) => {
            const current = prev[target];
            return current ? { ...prev, [target]: { ...current, name, resolving: false } } : prev;
          });
        });
    },
    [api, advance, points],
  );

  const handleMapPress = useCallback(
    (coordinate: LatLng) => setPointFromMap(active, coordinate, { advance: true }),
    [active, setPointFromMap],
  );

  const handleMarkerDragEnd = useCallback(
    (target: PickTarget, coordinate: LatLng) =>
      setPointFromMap(target, coordinate, { advance: false }),
    [setPointFromMap],
  );

  const selectPlace = useCallback(
    (place: Place) => {
      requestSeq.current[active] += 1;
      const coordinate = { latitude: place.lat, longitude: place.lng };
      advance(active, points[other(active)]);
      setPoints((prev) => ({
        ...prev,
        [active]: { coordinate, name: place.name, resolving: false },
      }));
      setFocus({ key: Date.now(), coordinate });
    },
    [active, advance, points],
  );

  const activate = useCallback((target: PickTarget) => {
    setActive(target);
    setQuery('');
  }, []);

  const { start, end } = points;
  const distance = useMemo(
    () => (start && end ? haversineMeters(start.coordinate, end.coordinate) : null),
    [start, end],
  );

  const suggestedName = start?.name && end?.name ? `${start.name} → ${end.name}` : '';
  const name = customName ?? suggestedName;
  const resolving = !!(start?.resolving || end?.resolving);

  let hint: string | null = null;
  if (!start || !end) hint = 'Tap the map or search to pick your start and destination.';
  else if (distance !== null && distance < MIN_DISTANCE_M)
    hint = 'Start and destination must be different.';

  const canSubmit = !!start && !!end && !hint && !resolving && name.trim().length > 0;

  const submit = useCallback(async () => {
    if (!start || !end || !canSubmit) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      const created = await api.paths.create({
        name: name.trim(),
        start_lat: start.coordinate.latitude,
        start_lng: start.coordinate.longitude,
        end_lat: end.coordinate.latitude,
        end_lng: end.coordinate.longitude,
        start_label: start.name,
        end_label: end.name,
      });
      setPoints({ start: null, end: null });
      setActive('start');
      setQuery('');
      setCustomName(null);
      router.push(pathDetailHref(created.id));
    } catch (err) {
      if (err instanceof ApiError && (err.status === 409 || err.status === 422) && err.code === 'PATH_LIMIT') {
        setSubmitError("You've reached the maximum number of routes.");
      } else {
        setSubmitError(err instanceof Error ? err.message : 'Could not create route.');
      }
    } finally {
      setSubmitting(false);
    }
  }, [api, canSubmit, end, name, router, start]);

  return {
    start,
    end,
    active,
    activate,
    query,
    setQuery,
    search,
    selectPlace,
    handleMapPress,
    handleMarkerDragEnd,
    focus,
    distance,
    name,
    setName: setCustomName,
    hint,
    canSubmit,
    submitting,
    submitError,
    submit,
  };
}
