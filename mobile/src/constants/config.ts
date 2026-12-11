export const API_URL = process.env.EXPO_PUBLIC_API_URL ?? '';
export const API_TIMEOUT_MS = 15000;

/** Legal pages are served by the backend. */
const BASE_URL = API_URL.replace(/\/+$/, '');
export const PRIVACY_POLICY_URL = `${BASE_URL}/privacy`;

if (!API_URL && __DEV__) {
  console.warn(
    '[Runki] EXPO_PUBLIC_API_URL is not set. API calls will fail. ' +
      'Add it to mobile/.env (e.g. EXPO_PUBLIC_API_URL=http://<your-lan-ip>:3000) and restart Metro.',
  );
}
