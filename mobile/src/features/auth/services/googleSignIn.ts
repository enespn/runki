import { Platform } from 'react-native';
import {
  GoogleSignin,
  isErrorWithCode,
  isSuccessResponse,
  statusCodes,
} from '@react-native-google-signin/google-signin';

/** Google sign-in is Android-only; iOS offers e-mail/password (App Store guideline 4.8). */
export const GOOGLE_SIGN_IN_AVAILABLE = Platform.OS === 'android';

const WEB_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID ?? '';

/** A sign-in failure with a message that is safe to show to the user. */
export class GoogleSignInError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'GoogleSignInError';
  }
}

let configured = false;

function ensureConfigured(): void {
  if (!GOOGLE_SIGN_IN_AVAILABLE) throw new GoogleSignInError('Google sign-in is not available on this device.');
  if (!WEB_CLIENT_ID) {
    throw new GoogleSignInError(
      __DEV__
        ? 'EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID is not set. Add it to mobile/.env.local and restart Metro.'
        : 'Google sign-in is not available right now.',
    );
  }
  if (!configured) {
    GoogleSignin.configure({ webClientId: WEB_CLIENT_ID, offlineAccess: false });
    configured = true;
  }
}

function isDeveloperError(err: unknown): boolean {
  const code = isErrorWithCode(err) ? String(err.code) : '';
  const message = err instanceof Error ? err.message : '';
  return code === '10' || code === 'DEVELOPER_ERROR' || /DEVELOPER_ERROR/.test(message);
}

/** Opens the Google account picker. Resolves to the Google ID token, or null if the user cancelled. */
export async function requestGoogleIdToken(): Promise<string | null> {
  ensureConfigured();
  try {
    await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
    const response = await GoogleSignin.signIn();
    if (!isSuccessResponse(response)) return null;
    const idToken = response.data.idToken;
    if (!idToken) throw new GoogleSignInError('Google did not return an ID token. Please try again.');
    return idToken;
  } catch (err) {
    if (err instanceof GoogleSignInError) throw err;
    if (isErrorWithCode(err)) {
      if (err.code === statusCodes.SIGN_IN_CANCELLED || err.code === statusCodes.IN_PROGRESS) return null;
      if (err.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
        throw new GoogleSignInError('Google Play Services is missing or out of date. Update it and try again.');
      }
    }
    if (isDeveloperError(err)) {
      throw new GoogleSignInError(
        __DEV__
          ? 'Google sign-in is misconfigured (DEVELOPER_ERROR). Check the Android OAuth client package name & SHA-1.'
          : 'Google sign-in failed. Please try again later.',
      );
    }
    throw new GoogleSignInError('Google sign-in failed. Please try again.');
  }
}

export async function signOutOfGoogle(): Promise<void> {
  if (!GOOGLE_SIGN_IN_AVAILABLE) return;
  try {
    ensureConfigured();
    await GoogleSignin.signOut();
  } catch {
    // Best effort: the local session is already gone.
  }
}
