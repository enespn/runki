import { StyleSheet } from 'react-native';

import type { Theme } from '@/theme';

export const createStyles = ({ colors, spacing, radius, typography }: Theme) =>
  StyleSheet.create({
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
      paddingVertical: spacing.md,
    },
    border: { borderBottomWidth: 1, borderBottomColor: colors.border },
    iconWrap: {
      width: 40,
      height: 40,
      borderRadius: radius.pill,
      backgroundColor: colors.primarySoft,
      alignItems: 'center',
      justifyContent: 'center',
    },
    body: { flex: 1, gap: spacing.xxs },
    date: { ...typography.bodyStrong, color: colors.text },
    meta: { ...typography.caption, color: colors.textSecondary },
    distance: { ...typography.subheading, color: colors.primary },
  });
