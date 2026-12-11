/** World-scale default so users can pick points between distant cities. */
export const DEFAULT_MAP_REGION = {
  latitude: 35,
  longitude: 25,
  latitudeDelta: 60,
  longitudeDelta: 60,
} as const;

/** Number of segments used when drawing a great-circle line. */
export const ROUTE_LINE_SAMPLES = 64;

export const SEARCH_DEBOUNCE_MS = 400;
export const SEARCH_MIN_CHARS = 2;
