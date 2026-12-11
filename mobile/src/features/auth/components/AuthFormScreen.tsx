import { Redirect, useRouter } from 'expo-router';
import { useMemo, type ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, Text, View } from 'react-native';

import { Icon, Screen } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { useTheme } from '@/theme';

import { useAuth } from '../hooks/useAuth';
import { createStyles } from './AuthFormScreen.styles';

type AuthFormScreenProps = {
  title: string;
  subtitle?: string;
  error?: string | null;
  children: ReactNode;
  /** Rendered under the form (links to the other auth screens). */
  footer?: ReactNode;
};

/** Shared chrome for the e-mail auth screens: back button, heading, error banner, redirect once signed in. */
export function AuthFormScreen({ title, subtitle, error, children, footer }: AuthFormScreenProps) {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const router = useRouter();
  const { status } = useAuth();

  if (status === 'signedIn') {
    return <Redirect href={ROUTES.home} />;
  }

  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));

  return (
    <Screen scroll>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.content}>
        <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={goBack} style={styles.back}>
          <Icon name="chevron-back" size={22} color={theme.colors.text} />
        </Pressable>

        <View style={styles.heading}>
          <Text style={styles.title}>{title}</Text>
          {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
        </View>

        {error ? (
          <View style={styles.errorBox}>
            <Icon name="alert-circle" size={18} color={theme.colors.danger} />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        <View style={styles.form}>{children}</View>

        {footer ? <View style={styles.footer}>{footer}</View> : null}
      </KeyboardAvoidingView>
    </Screen>
  );
}
