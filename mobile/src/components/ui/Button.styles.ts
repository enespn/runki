import { StyleSheet } from 'react-native';

import type { Theme } from '@/theme';

export const createStyles = ({ colors, spacing, radius, typography, shadows }: Theme) =>
  StyleSheet.create({
    base: {
      minHeight: 52,
      borderRadius: radius.lg,
      paddingHorizontal: spacing.xl,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: spacing.sm,
    },
    primary: { backgroundColor: colors.primary, ...shadows.glow },
    primaryPressed: { backgroundColor: colors.primaryPressed },
    secondary: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
    },
    secondaryPressed: { backgroundColor: colors.surfaceAlt },
    danger: {
      backgroundColor: colors.dangerSoft,
    },
    dangerPressed: { opacity: 0.8 },
    ghost: { backgroundColor: 'transparent' },
    ghostPressed: { backgroundColor: colors.surfaceAlt },
    disabled: { opacity: 0.5 },
    fullWidth: { alignSelf: 'stretch' },
    label: { ...typography.button },
    labelPrimary: { color: colors.onPrimary },
    labelSecondary: { color: colors.text },
    labelDanger: { color: colors.danger },
    labelGhost: { color: colors.primary },
  });
