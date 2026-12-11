import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { AuthProvider } from '@/features/auth/AuthProvider';
import { PendingRunsSync } from '@/features/run/components/PendingRunsSync';
// Side-effect import: registers the background location task at app start.
import '@/features/run/services/locationTask';

export default function RootLayout() {
  return (
    <AuthProvider>
      <StatusBar style="auto" />
      <PendingRunsSync />
      <Stack screenOptions={{ headerShown: false }} />
    </AuthProvider>
  );
}
