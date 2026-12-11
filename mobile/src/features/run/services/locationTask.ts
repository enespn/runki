import * as TaskManager from 'expo-task-manager';
import type { LocationObject } from 'expo-location';

import { TRACKING_TASK_NAME } from '../constants';
import type { GpsFix } from '../logic/types';
import { feedFixes } from './fixIngest';

export function toGpsFix(location: LocationObject): GpsFix {
  return {
    latitude: location.coords.latitude,
    longitude: location.coords.longitude,
    accuracy: location.coords.accuracy,
    timestamp: location.timestamp,
    mocked: location.mocked,
    speed: location.coords.speed,
  };
}

type TaskBody = { data?: { locations?: LocationObject[] }; error?: unknown };

/**
 * Must run at module scope and be imported from the app entry (app/_layout.tsx) so the task is
 * registered even when the OS starts the JS runtime in the background.
 */
if (!TaskManager.isTaskDefined(TRACKING_TASK_NAME)) {
  TaskManager.defineTask(TRACKING_TASK_NAME, async ({ data, error }: TaskBody) => {
    if (error || !data?.locations?.length) return;
    const fixes = data.locations.map(toGpsFix);
    await feedFixes(fixes, 'task');
  });
}
