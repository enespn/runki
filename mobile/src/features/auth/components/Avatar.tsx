import { Image } from 'expo-image';
import { useMemo } from 'react';
import { Text, View } from 'react-native';

import { useTheme } from '@/theme';
import type { User } from '@/types';

import { createStyles } from './Avatar.styles';

type AvatarProps = {
  user: Pick<User, 'name' | 'email' | 'avatar_url'>;
  size?: number;
};

function initials(user: AvatarProps['user']): string {
  const source = user.name.trim() || user.email.trim();
  const parts = source.split(/\s+/).filter(Boolean);
  const letters = parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : source.slice(0, 2);
  return letters.toUpperCase();
}

/** Profile picture, or the user's initials when there is none. */
export function Avatar({ user, size = 40 }: AvatarProps) {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme, size), [theme, size]);

  return (
    <View style={styles.root}>
      {user.avatar_url ? (
        <Image source={{ uri: user.avatar_url }} style={styles.image} contentFit="cover" />
      ) : (
        <Text style={styles.initials}>{initials(user)}</Text>
      )}
    </View>
  );
}
