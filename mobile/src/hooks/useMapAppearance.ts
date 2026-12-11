import { Platform } from 'react-native';
import { PROVIDER_GOOGLE, type Provider } from 'react-native-maps';

import { darkMapStyle, useTheme } from '@/theme';

/** Theme-aware props to spread onto a `MapView`. */
export function useMapAppearance() {
  const { isDark } = useTheme();
  return {
    // Google provider on Android (supports customMapStyle); Apple Maps on iOS.
    provider: (Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined) as Provider | undefined,
    customMapStyle: isDark ? darkMapStyle : undefined,
    userInterfaceStyle: isDark ? ('dark' as const) : ('light' as const),
  };
}
