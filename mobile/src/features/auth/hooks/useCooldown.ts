import { useCallback, useEffect, useState } from 'react';

/** Counts down whole seconds from `initialSeconds`; `restart` begins another countdown. */
export function useCooldown(initialSeconds: number) {
  const [remaining, setRemaining] = useState(initialSeconds);

  useEffect(() => {
    if (remaining <= 0) return;
    const timer = setTimeout(() => setRemaining((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [remaining]);

  const restart = useCallback(() => setRemaining(initialSeconds), [initialSeconds]);

  return { remaining, restart };
}
