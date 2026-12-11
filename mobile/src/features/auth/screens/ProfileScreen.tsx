import { Redirect, useRouter } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Button, Card, Icon, Screen } from '@/components/ui';
import { useTheme } from '@/theme';

import { PrivacyPolicyLink } from '../components/PrivacyPolicyLink';
import { Avatar } from '../components/Avatar';
import { useAuth } from '../hooks/useAuth';
import { useProfileActions } from '../hooks/useProfileActions';
import { createStyles } from './ProfileScreen.styles';

export default function ProfileScreen() {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const router = useRouter();
  const { status, user } = useAuth();
  const { busy, requestSignOut, requestDeleteAccount } = useProfileActions();

  if (status === 'signedOut') return <Redirect href="/" />;

  return (
    <Screen scroll>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back"
          hitSlop={12}
          onPress={() => router.back()}
          style={styles.back}
        >
          <Icon name="chevron-back" size={24} />
        </Pressable>
        <Text style={styles.title}>Profile</Text>
      </View>

      {user ? (
        <Card style={styles.profileCard}>
          <Avatar user={user} size={88} />
          <Text style={styles.name}>{user.name}</Text>
          <Text style={styles.email}>{user.email}</Text>
        </Card>
      ) : null}

      <View style={styles.actions}>
        <Button
          title="Sign out"
          icon="log-out-outline"
          variant="secondary"
          loading={busy === 'signOut'}
          disabled={busy !== null}
          onPress={requestSignOut}
        />
        <Button
          title="Delete account"
          icon="trash-outline"
          variant="danger"
          loading={busy === 'delete'}
          disabled={busy !== null}
          onPress={requestDeleteAccount}
        />
        <Text style={styles.hint}>
          Deleting your account deactivates it now and permanently removes it after 14 days.
        </Text>
        <PrivacyPolicyLink />
      </View>
    </Screen>
  );
}
