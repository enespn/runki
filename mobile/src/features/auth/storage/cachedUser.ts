import AsyncStorage from '@react-native-async-storage/async-storage';

import type { User } from '@/types';

const KEY = 'runki.cachedUser.v1';

/** Last known profile, so the app can open offline without ending the session. */
export async function readCachedUser(): Promise<User | null> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    const parsed = raw ? (JSON.parse(raw) as User) : null;
    return parsed && typeof parsed.id === 'string' ? parsed : null;
  } catch {
    return null;
  }
}

export async function writeCachedUser(user: User | null): Promise<void> {
  if (user) await AsyncStorage.setItem(KEY, JSON.stringify(user));
  else await AsyncStorage.removeItem(KEY);
}
