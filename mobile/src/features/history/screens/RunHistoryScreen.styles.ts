import { StyleSheet } from 'react-native';

import type { Theme } from '@/theme';

export const createStyles = ({ colors, spacing, typography }: Theme) =>
  StyleSheet.create({
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
      paddingTop: spacing.md,
      paddingBottom: spacing.lg,
    },
    title: { ...typography.title, color: colors.text },
    list: { gap: spacing.md, paddingBottom: spacing.xl, flexGrow: 1 },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    footer: { paddingVertical: spacing.lg, alignItems: 'center' },
    retry: { ...typography.caption, color: colors.primary },
  });
