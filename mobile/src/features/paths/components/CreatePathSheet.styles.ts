import { StyleSheet } from 'react-native';

import type { Theme } from '@/theme';

export const createStyles = ({ colors, spacing, radius, typography, shadows }: Theme) =>
  StyleSheet.create({
    sheet: {
      backgroundColor: colors.surface,
      borderTopLeftRadius: radius.xl,
      borderTopRightRadius: radius.xl,
      padding: spacing.xl,
      gap: spacing.lg,
      ...shadows.md,
    },
    grabber: {
      alignSelf: 'center',
      width: 40,
      height: 4,
      borderRadius: radius.pill,
      backgroundColor: colors.border,
      marginTop: -spacing.sm,
    },
    distanceRow: { flexDirection: 'row', alignItems: 'baseline', gap: spacing.sm },
    distance: { ...typography.title, color: colors.primary },
    distanceLabel: { ...typography.caption, color: colors.textSecondary },
    hint: { ...typography.body, color: colors.textSecondary },
    error: { ...typography.caption, color: colors.danger },
  });
