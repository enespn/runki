import { useCallback, useState } from 'react';

import { mapAuthError, type AuthAction, type MappedAuthError } from '../utils/authErrors';

export type AuthRequestResult<T> = { ok: true; value: T } | { ok: false; error: MappedAuthError };

/** Wraps an auth call with loading + mapped error state shared by all e-mail auth forms. */
export function useAuthRequest(action: AuthAction) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<MappedAuthError | null>(null);

  const run = useCallback(
    async <T>(task: () => Promise<T>): Promise<AuthRequestResult<T>> => {
      setLoading(true);
      setError(null);
      try {
        return { ok: true, value: await task() };
      } catch (err) {
        const mapped = mapAuthError(err, action);
        setError(mapped);
        return { ok: false, error: mapped };
      } finally {
        setLoading(false);
      }
    },
    [action],
  );

  return { run, loading, error, setError };
}
