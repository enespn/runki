import { useCallback, useState } from 'react';

import { useAuth } from './useAuth';

/** Runs the Google sign-in flow and exposes loading / error state for the UI. */
export function useGoogleSignIn() {
  const { signInWithGoogle } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const signIn = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      // A cancelled picker resolves to false and stays silent.
      await signInWithGoogle();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-in failed. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [signInWithGoogle]);

  return { signIn, loading, error };
}
