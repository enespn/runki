import * as Location from 'expo-location';

import { lightColors } from '@/theme/colors';

import {
  TRACKING_DISTANCE_INTERVAL_M,
  TRACKING_TASK_NAME,
  TRACKING_TIME_INTERVAL_MS,
} from '../constants';

export async function isTracking(): Promise<boolean> {
  try {
    return await Location.hasStartedLocationUpdatesAsync(TRACKING_TASK_NAME);
  } catch {
    return false;
  }
}

/** Starts GPS updates delivered to the background task (with an Android foreground service). */
export async function startTracking(): Promise<void> {
  if (await isTracking()) return;
  await Location.startLocationUpdatesAsync(TRACKING_TASK_NAME, {
    accuracy: Location.Accuracy.BestForNavigation,
    distanceInterval: TRACKING_DISTANCE_INTERVAL_M,
    timeInterval: TRACKING_TIME_INTERVAL_MS,
    activityType: Location.ActivityType.Fitness,
    pausesUpdatesAutomatically: false,
    showsBackgroundLocationIndicator: true,
    foregroundService: {
      notificationTitle: 'Runki is tracking your run',
      notificationBody: 'Open Runki to see your progress.',
      notificationColor: lightColors.primary,
    },
  });
}

export async function stopTracking(): Promise<void> {
  if (await isTracking()) {
    await Location.stopLocationUpdatesAsync(TRACKING_TASK_NAME);
  }
}
