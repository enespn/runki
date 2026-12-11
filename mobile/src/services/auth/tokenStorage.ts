import * as SecureStore from 'expo-secure-store';

const REFRESH_TOKEN_KEY = 'runki.refreshToken';

/** The refresh token is the only credential persisted on the device. */
export const refreshTokenStorage = {
  get: (): Promise<string | null> => SecureStore.getItemAsync(REFRESH_TOKEN_KEY),
  set: (token: string): Promise<void> => SecureStore.setItemAsync(REFRESH_TOKEN_KEY, token),
  clear: (): Promise<void> => SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY),
};
