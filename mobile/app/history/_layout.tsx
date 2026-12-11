import { Redirect, Stack } from 'expo-router';

import { useAuth } from '@/features/auth/hooks/useAuth';

/** Auth guard + stack for the run history screen. */
export default function HistoryStackLayout() {
  const { status } = useAuth();

  if (status === 'signedOut') {
    return <Redirect href="/" />;
  }

  return <Stack screenOptions={{ headerShown: false }} />;
}
