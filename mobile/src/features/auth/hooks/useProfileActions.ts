import { useCallback, useState } from 'react';
import { Alert } from 'react-native';

import { stopTracking } from '@/features/run/services/locationTracker';
import { loadSession } from '@/features/run/state/runSessionStore';

import { useAuth } from './useAuth';

function confirm(title: string, message: string, confirmLabel: string): Promise<boolean> {
  return new Promise((resolve) => {
    Alert.alert(
      title,
      message,
      [
        { text: 'Cancel', style: 'cancel', onPress: () => resolve(false) },
        { text: confirmLabel, style: 'destructive', onPress: () => resolve(true) },
      ],
      { cancelable: true, onDismiss: () => resolve(false) },
    );
  });
}

/** Sign out / delete account with the confirmations they need. */
export function useProfileActions() {
  const { signOut, deleteAccount } = useAuth();
  const [busy, setBusy] = useState<'signOut' | 'delete' | null>(null);

  /** Warns about an unfinished run; stops its GPS tracking when the user goes ahead. */
  const confirmActiveRun = useCallback(async (action: string): Promise<boolean> => {
    const active = await loadSession();
    if (!active) return true;
    const ok = await confirm(
      'Run in progress',
      `You have an unfinished run. If you ${action}, tracking stops and the run will not be saved to your route.`,
      'Continue',
    );
    if (ok) await stopTracking().catch(() => undefined);
    return ok;
  }, []);

  const requestSignOut = useCallback(async () => {
    if (!(await confirmActiveRun('sign out'))) return;
    setBusy('signOut');
    try {
      await signOut();
    } finally {
      setBusy(null);
    }
  }, [confirmActiveRun, signOut]);

  const requestDeleteAccount = useCallback(async () => {
    const first = await confirm(
      'Delete account?',
      'Your account will be deactivated now and permanently deleted after 14 days, including your routes and runs. To cancel within 14 days, contact support.',
      'Delete',
    );
    if (!first) return;
    const second = await confirm('Are you sure?', 'You will be signed out of this device right away.', 'Delete account');
    if (!second) return;
    if (!(await confirmActiveRun('delete your account'))) return;
    setBusy('delete');
    try {
      await deleteAccount();
    } catch (err) {
      Alert.alert('Could not delete account', err instanceof Error ? err.message : 'Please try again.');
    } finally {
      setBusy(null);
    }
  }, [confirmActiveRun, deleteAccount]);

  return { busy, requestSignOut, requestDeleteAccount };
}
