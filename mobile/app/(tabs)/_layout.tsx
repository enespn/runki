import { Redirect, Tabs } from 'expo-router';
import { useMemo } from 'react';
import { ActivityIndicator, View } from 'react-native';

import { Icon, type IconName } from '@/components/ui';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { useTheme } from '@/theme';

import { createStyles } from '@/components/navigation/TabLayout.styles';

function tabIcon(active: IconName, inactive: IconName) {
  // eslint-disable-next-line react/display-name
  return ({ color, size, focused }: { color: string; size: number; focused: boolean }) => (
    <Icon name={focused ? active : inactive} size={size} color={color} />
  );
}

export default function TabLayout() {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const { status } = useAuth();

  // Single auth guard for every tab screen.
  if (status === 'loading') {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    );
  }

  if (status === 'signedOut') {
    return <Redirect href="/" />;
  }

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: theme.colors.primary,
        tabBarInactiveTintColor: theme.colors.tabInactive,
        tabBarStyle: styles.tabBar,
        tabBarLabelStyle: styles.tabLabel,
      }}
    >
      <Tabs.Screen name="home" options={{ title: 'Home', tabBarIcon: tabIcon('home', 'home-outline') }} />
      <Tabs.Screen
        name="create"
        options={{
          title: 'New Route',
          tabBarIcon: tabIcon('add-circle', 'add-circle-outline'),
        }}
      />
      <Tabs.Screen
        name="paths"
        options={{
          title: 'My Routes',
          tabBarIcon: tabIcon('map', 'map-outline'),
        }}
      />
      <Tabs.Screen
        name="stats"
        options={{
          title: 'Stats',
          tabBarIcon: tabIcon('stats-chart', 'stats-chart-outline'),
        }}
      />
    </Tabs>
  );
}
