import * as Location from 'expo-location';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Linking } from 'react-native';

export type PermissionStep =
  | 'checking'
  | 'servicesOff'
  | 'needForeground'
  | 'foregroundBlocked'
  | 'backgroundPrimer'
  | 'ready';

/**
 * Permission flow: location services, then foreground permission, then an explanatory primer
 * for background permission. Declining background still allows running (screen must stay on).
 */
export function useLocationPermissions() {
  const [step, setStep] = useState<PermissionStep>('checking');
  const [backgroundGranted, setBackgroundGranted] = useState(false);
  const skippedBackground = useRef(false);

  const refresh = useCallback(async () => {
    try {
      if (!(await Location.hasServicesEnabledAsync())) {
        setStep('servicesOff');
        return;
      }
      const fg = await Location.getForegroundPermissionsAsync();
      if (!fg.granted) {
        setStep(fg.canAskAgain ? 'needForeground' : 'foregroundBlocked');
        return;
      }
      const bg = await Location.getBackgroundPermissionsAsync();
      setBackgroundGranted(bg.granted);
      setStep(bg.granted || skippedBackground.current ? 'ready' : 'backgroundPrimer');
    } catch {
      setStep('needForeground');
    }
  }, []);

  useEffect(() => {
    void refresh();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') void refresh();
    });
    return () => sub.remove();
  }, [refresh]);

  const requestForeground = useCallback(async () => {
    const res = await Location.requestForegroundPermissionsAsync();
    if (!res.granted) setStep(res.canAskAgain ? 'needForeground' : 'foregroundBlocked');
    else await refresh();
  }, [refresh]);

  const requestBackground = useCallback(async () => {
    try {
      const res = await Location.requestBackgroundPermissionsAsync();
      setBackgroundGranted(res.granted);
      if (!res.granted) skippedBackground.current = true;
    } catch {
      skippedBackground.current = true;
    }
    await refresh();
  }, [refresh]);

  const skipBackground = useCallback(() => {
    skippedBackground.current = true;
    void refresh();
  }, [refresh]);

  const openSettings = useCallback(() => {
    void Linking.openSettings();
  }, []);

  return {
    step,
    backgroundGranted,
    requestForeground,
    requestBackground,
    skipBackground,
    openSettings,
    refresh,
  };
}
