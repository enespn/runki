import * as WebBrowser from 'expo-web-browser';
import { useMemo } from 'react';
import { Pressable, Text } from 'react-native';

import { PRIVACY_POLICY_URL } from '@/constants/config';
import { useTheme } from '@/theme';

import { createStyles } from './PrivacyPolicyLink.styles';

/** Opens the privacy policy (served by the backend) in an in-app browser. */
export function PrivacyPolicyLink() {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel="Privacy Policy"
      hitSlop={8}
      onPress={() => void WebBrowser.openBrowserAsync(PRIVACY_POLICY_URL).catch(() => undefined)}
      style={styles.link}
    >
      <Text style={styles.text}>Privacy Policy</Text>
    </Pressable>
  );
}
