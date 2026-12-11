import { StyleSheet } from 'react-native';

import type { Theme } from '@/theme';

export const createStyles = ({ colors, spacing, radius, typography, shadows }: Theme) =>
  StyleSheet.create({
    button: {
      flex: 1,
      height: 64,
      borderRadius: radius.lg,
      backgroundColor: colors.primary,
      overflow: 'hidden',
      justifyContent: 'center',
      ...shadows.glow,
    },
    fill: {
      position: 'absolute',
      left: 0,
      top: 0,
      bottom: 0,
      backgroundColor: colors.primaryPressed,
    },
    content: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm },
    label: { ...typography.button, color: colors.onPrimary },
  });
