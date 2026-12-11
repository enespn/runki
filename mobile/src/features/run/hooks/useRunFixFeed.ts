import * as Location from 'expo-location';
import { useEffect } from 'react';

import { TRACKING_DISTANCE_INTERVAL_M } from '../constants';
import { feedFixes } from '../services/fixIngest';
import { toGpsFix } from '../services/locationTask';

/**
 * Foreground feed: while the run screen is active, also subscribe with `watchPositionAsync` and
 * push fixes into the same session. The background task keeps working when the app is hidden;
 * applyFixes drops duplicates by timestamp, so both sources can run side by side.
 */
export function useRunFixFeed(enabled: boolean): void {
  useEffect(() => {
    if (!enabled) return undefined;
    let cancelled = false;
    let subscription: Location.LocationSubscription | null = null;

    Location.watchPositionAsync(
      {
        accuracy: Location.Accuracy.BestForNavigation,
        timeInterval: 1000,
        distanceInterval: TRACKING_DISTANCE_INTERVAL_M,
      },
      (loc) => {
        void feedFixes([toGpsFix(loc)], 'watch');
      },
    )
      .then((sub) => {
        if (cancelled) sub.remove();
        else subscription = sub;
      })
      .catch(() => undefined);

    return () => {
      cancelled = true;
      subscription?.remove();
    };
  }, [enabled]);
}
