import { Redirect, Stack } from 'expo-router';

import { useAuth } from '@/features/auth/hooks/useAuth';

/** Auth guard + stack for the run screen. Swipe-back is disabled so a run cannot be left by accident. */
export default function RunStackLayout() {
  const { status } = useAuth();

  if (status === 'signedOut') {
    return <Redirect href="/" />;
  }

  return <Stack screenOptions={{ headerShown: false, gestureEnabled: false, animation: 'slide_from_bottom' }} />;
}
