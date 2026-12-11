import type { LatLng } from '@/types';

export type PickTarget = 'start' | 'end';

/** A selected route endpoint plus the human readable label resolved for it. */
export type PickedPoint = {
  coordinate: LatLng;
  /** Short place name, e.g. "Istanbul". Null until resolved (or if reverse geocoding failed). */
  name: string | null;
  /** True while a reverse geocode request is in flight. */
  resolving: boolean;
};

/** One-shot request to move the map camera. A new object (new `key`) triggers an animation. */
export type MapFocus = { key: number; coordinate: LatLng };
