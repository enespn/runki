import { Redirect, useRouter } from 'expo-router';
import { useMemo } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';

import { Button, Icon, Overline, Screen } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { useTheme } from '@/theme';

import { GOOGLE_SIGN_IN_AVAILABLE } from '../services/googleSignIn';
import { PrivacyPolicyLink } from '../components/PrivacyPolicyLink';
import { useGoogleSignIn } from '../hooks/useGoogleSignIn';
import { useAuth } from '../hooks/useAuth';
import { createStyles } from './WelcomeScreen.styles';

export default function WelcomeScreen() {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const router = useRouter();
  const { status } = useAuth();
  const { signIn, loading, error } = useGoogleSignIn();

  if (status === 'loading') {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    );
  }

  if (status === 'signedIn') {
    return <Redirect href={ROUTES.home} />;
  }

  return (
    <Screen>
      <View style={styles.content}>
        <View style={styles.hero}>
          <View style={styles.logo}>
            <Icon name="flash" size={36} color={theme.colors.onPrimary} />
          </View>
          <Overline style={styles.overline}>Runki</Overline>
          <Text style={styles.title}>Run anywhere.{'\n'}Travel everywhere.</Text>
          <Text style={styles.subtitle}>
            Pick two points on the map, say Istanbul and Milan. Then run wherever you are, even your own
            street, and watch every kilometer carry you along that line.
          </Text>
        </View>

        <View style={styles.footer}>
          {error ? (
            <View style={styles.errorBox}>
              <Icon name="alert-circle" size={18} color={theme.colors.danger} />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}
          {GOOGLE_SIGN_IN_AVAILABLE ? (
            <Button
              title="Continue with Google"
              icon="logo-google"
              variant="secondary"
              loading={loading}
              onPress={signIn}
            />
          ) : null}
          <Button title="Sign in with e-mail" icon="mail" onPress={() => router.push(ROUTES.signIn)} />
          <Button title="Create an account" variant="ghost" onPress={() => router.push(ROUTES.signUp)} />
          <PrivacyPolicyLink />
        </View>
      </View>
    </Screen>
  );
}
