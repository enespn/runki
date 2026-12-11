import { StyleSheet } from 'react-native';

import type { Theme } from '@/theme';

export const createStyles = ({ colors, typography }: Theme, size: number) =>
  StyleSheet.create({
    root: {
      width: size,
      height: size,
      borderRadius: size / 2,
      overflow: 'hidden',
      backgroundColor: colors.primarySoft,
      alignItems: 'center',
      justifyContent: 'center',
    },
    image: { width: size, height: size },
    initials: {
      ...typography.bodyStrong,
      fontSize: Math.max(12, Math.round(size * 0.38)),
      color: colors.primary,
    },
  });
