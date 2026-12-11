import AsyncStorage from '@react-native-async-storage/async-storage';

import { scopedKey } from '@/services/storage/userScope';

import { STORAGE_KEY_ACTIVE_RUN } from '../constants';
import type { RunSession } from '../logic/types';

/** The active run belongs to the signed-in user; with nobody signed in there is no run. */
export async function readActiveRun(): Promise<RunSession | null> {
  try {
    const key = await scopedKey(STORAGE_KEY_ACTIVE_RUN);
    if (!key) return null;
    const raw = await AsyncStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as RunSession;
    return typeof parsed?.clientId === 'string' && typeof parsed.pathId === 'number' ? parsed : null;
  } catch {
    return null;
  }
}

export async function writeActiveRun(session: RunSession | null): Promise<void> {
  const key = await scopedKey(STORAGE_KEY_ACTIVE_RUN);
  if (!key) return;
  if (session) await AsyncStorage.setItem(key, JSON.stringify(session));
  else await AsyncStorage.removeItem(key);
}
