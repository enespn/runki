import { api } from '@/services/api';

/** Returns the app-wide API modules (stable reference). */
export function useApi() {
  return api;
}
