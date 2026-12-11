import * as Location from 'expo-location';
import { useEffect, useState } from 'react';

/** Live GPS accuracy (meters) from a lightweight foreground watcher; null while searching. */
export function useGpsAccuracy(enabled: boolean): number | null {
  const [accuracy, setAccuracy] = useState<number | null>(null);

  useEffect(() => {
    if (!enabled) return undefined;
    let cancelled = false;
    let subscription: Location.LocationSubscription | null = null;

    Location.watchPositionAsync(
      { accuracy: Location.Accuracy.BestForNavigation, timeInterval: 2000, distanceInterval: 0 },
      (loc) => setAccuracy(loc.coords.accuracy),
    )
      .then((sub) => {
        if (cancelled) sub.remove();
        else subscription = sub;
      })
      .catch(() => setAccuracy(null));

    return () => {
      cancelled = true;
      subscription?.remove();
    };
  }, [enabled]);

  return enabled ? accuracy : null;
}
