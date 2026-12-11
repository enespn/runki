import AsyncStorage from '@react-native-async-storage/async-storage';

const LAST_USER_KEY = 'runki.storageUser.v1';
const MIGRATION_KEY = 'runki.storageScopeMigrated.v1';

let loaded = false;
let currentUserId: string | null = null;

/**
 * Per-user storage keys. The id is also persisted so the headless background-location task
 * (which runs without the React tree) writes to the same user's keys as the foreground app.
 */
export async function setStorageUser(userId: string | null): Promise<void> {
  loaded = true;
  currentUserId = userId;
  if (userId) await AsyncStorage.setItem(LAST_USER_KEY, userId);
  else await AsyncStorage.removeItem(LAST_USER_KEY);
}

export async function getStorageUser(): Promise<string | null> {
  if (!loaded) {
    currentUserId = await AsyncStorage.getItem(LAST_USER_KEY);
    loaded = true;
  }
  return currentUserId;
}

/** `null` while nobody is signed in: callers must treat that as "no storage". */
export async function scopedKey(baseKey: string): Promise<string | null> {
  const userId = await getStorageUser();
  return userId ? `${baseKey}.u.${userId}` : null;
}

export async function clearUserData(userId: string, baseKeys: readonly string[]): Promise<void> {
  await AsyncStorage.multiRemove(baseKeys.map((k) => `${k}.u.${userId}`));
}

/** One-time: drops data stored before keys were user-specific (its owner is unknown). */
export async function removeLegacyKeys(legacyKeys: readonly string[]): Promise<void> {
  if ((await AsyncStorage.getItem(MIGRATION_KEY)) === 'done') return;
  await AsyncStorage.multiRemove([...legacyKeys]);
  await AsyncStorage.setItem(MIGRATION_KEY, 'done');
}
