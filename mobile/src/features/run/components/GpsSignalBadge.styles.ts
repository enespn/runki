import { StyleSheet } from 'react-native';

import type { Theme } from '@/theme';

export const createStyles = ({ colors, spacing, radius, typography }: Theme) =>
  StyleSheet.create({
    wrap: { flexShrink: 1, maxWidth: '70%', gap: spacing.xs },
    badge: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
      alignSelf: 'flex-start',
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.sm,
      borderRadius: radius.pill,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
    },
    bars: { flexDirection: 'row', alignItems: 'flex-end', gap: 2 },
    bar: { width: 4, borderRadius: 2 },
    barOff: { backgroundColor: colors.border },
    hint: {
      ...typography.caption,
      color: colors.textSecondary,
      alignSelf: 'flex-start',
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.xs,
      borderRadius: radius.md,
      backgroundColor: colors.surface,
      overflow: 'hidden',
    },
    label: { ...typography.caption, color: colors.textSecondary },
  });
