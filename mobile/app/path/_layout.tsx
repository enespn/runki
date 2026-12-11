import { Redirect, Stack } from 'expo-router';

import { useAuth } from '@/features/auth/hooks/useAuth';

/** Auth guard + stack for screens that live outside the tab bar. */
export default function PathStackLayout() {
  const { status } = useAuth();

  if (status === 'signedOut') {
    return <Redirect href="/" />;
  }

  return <Stack screenOptions={{ headerShown: false }} />;
}
