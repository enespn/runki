import { StyleSheet } from 'react-native';

import type { Theme } from '@/theme';

export const createStyles = ({ colors, spacing, typography }: Theme) =>
  StyleSheet.create({
    root: {
      flex: 1,
      backgroundColor: colors.background,
      alignItems: 'center',
      justifyContent: 'center',
    },
    label: { ...typography.overline, color: colors.textMuted },
    number: {
      fontSize: 160,
      lineHeight: 180,
      fontWeight: '800',
      color: colors.primary,
    },
    cancel: {
      position: 'absolute',
      bottom: spacing.xxxl,
      left: spacing.xl,
      right: spacing.xl,
    },
  });
