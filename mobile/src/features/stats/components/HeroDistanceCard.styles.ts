import { StyleSheet } from 'react-native';

import type { Theme } from '@/theme';

export const createStyles = ({ colors, spacing, typography, shadows }: Theme) =>
  StyleSheet.create({
    card: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
      gap: spacing.xs,
      ...shadows.glow,
    },
    overline: { ...typography.overline, color: colors.onPrimary, opacity: 0.8 },
    row: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.sm },
    value: {
      ...typography.display,
      fontSize: 56,
      lineHeight: 60,
      color: colors.onPrimary,
    },
    unit: {
      ...typography.heading,
      color: colors.onPrimary,
      opacity: 0.85,
      paddingBottom: spacing.sm,
    },
    caption: { ...typography.caption, color: colors.onPrimary, opacity: 0.85 },
  });
