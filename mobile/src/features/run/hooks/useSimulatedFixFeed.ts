import * as Location from 'expo-location';
import { useEffect } from 'react';

import type { LatLng } from '@/types';

import { createSimulator, SIM_FALLBACK_ORIGIN, SIM_INTERVAL_MS } from '../logic/simulation';
import { feedFixes, setSimulationActive } from '../services/fixIngest';

/**
 * Dev only. While `enabled`, real GPS sources are muted and fake fixes (~3 m/s, accuracy 5 m,
 * 1 per second) start from `lastKnown` (or the device's last known location) and go through the
 * exact same pipeline as real ones.
 */
export function useSimulatedFixFeed(enabled: boolean, lastKnown: LatLng | null): void {
  useEffect(() => {
    if (!__DEV__ || !enabled) return undefined;
    let cancelled = false;
    let timer: ReturnType<typeof setInterval> | null = null;
    setSimulationActive(true);

    void (async () => {
      let origin = lastKnown;
      if (!origin) {
        try {
          const last = await Location.getLastKnownPositionAsync();
          if (last) origin = { latitude: last.coords.latitude, longitude: last.coords.longitude };
        } catch {
          // fall through to the default origin
        }
      }
      if (cancelled) return;
      const sim = createSimulator(origin ?? SIM_FALLBACK_ORIGIN);
      timer = setInterval(() => {
        void feedFixes([sim.next(Date.now())], 'sim');
      }, SIM_INTERVAL_MS);
    })();

    return () => {
      cancelled = true;
      if (timer) clearInterval(timer);
      setSimulationActive(false);
    };
    // lastKnown is only the starting point: restarting the simulation on every fix would reset it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled]);
}
