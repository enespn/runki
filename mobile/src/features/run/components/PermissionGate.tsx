import { useMemo } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';

import { Button, Card, Icon, type IconName } from '@/components/ui';
import { useTheme } from '@/theme';

import type { useLocationPermissions } from '../hooks/useLocationPermissions';
import { createStyles } from './PermissionGate.styles';

type PermissionGateProps = {
  permissions: ReturnType<typeof useLocationPermissions>;
};

type Content = {
  icon: IconName;
  title: string;
  message: string;
};

const CONTENT = {
  servicesOff: {
    icon: 'location-outline',
    title: 'Location is turned off',
    message: 'Turn on location services in your device settings so Runki can measure your run.',
  },
  needForeground: {
    icon: 'navigate-outline',
    title: 'Allow location access',
    message: 'Runki measures the distance you really run with GPS and adds it to your route.',
  },
  foregroundBlocked: {
    icon: 'lock-closed-outline',
    title: 'Location access is blocked',
    message: 'Open settings and allow location for Runki to start running.',
  },
  backgroundPrimer: {
    icon: 'phone-portrait-outline',
    title: 'Track runs with the screen off',
    message:
      'Runki collects your location to measure your run, including when the app is closed or not in use (for example, when your phone is locked in your pocket). This is used only for run tracking while a run is active, and is never used for ads. On the next screen, choose "Allow all the time" (Android) or "Always" (iOS). You can skip this and keep the screen on instead.',
  },
} as const satisfies Record<string, Content>;

export function PermissionGate({ permissions }: PermissionGateProps) {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const { step } = permissions;

  if (step === 'ready') return null;
  if (step === 'checking') {
    return (
      <View style={styles.loading}>
        <ActivityIndicator color={theme.colors.primary} />
      </View>
    );
  }

  const content = CONTENT[step];

  return (
    <Card style={styles.card}>
      <View style={styles.iconWrap}>
        <Icon name={content.icon} size={28} color={theme.colors.primary} />
      </View>
      <Text style={styles.title}>{content.title}</Text>
      <Text style={styles.message}>{content.message}</Text>
      <View style={styles.actions}>
        {step === 'needForeground' ? (
          <Button title="Allow location" onPress={() => void permissions.requestForeground()} />
        ) : null}
        {step === 'backgroundPrimer' ? (
          <>
            <Button title="Continue" onPress={() => void permissions.requestBackground()} />
            <Button title="Not now, keep screen on" variant="ghost" onPress={permissions.skipBackground} />
          </>
        ) : null}
        {step === 'servicesOff' || step === 'foregroundBlocked' ? (
          <>
            <Button title="Open settings" onPress={permissions.openSettings} />
            <Button title="Check again" variant="ghost" onPress={() => void permissions.refresh()} />
          </>
        ) : null}
      </View>
    </Card>
  );
}
