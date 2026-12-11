import { StyleSheet } from 'react-native';

import type { Theme } from '@/theme';

export const createStyles = ({ colors, spacing, radius, typography }: Theme) =>
  StyleSheet.create({
    backdrop: {
      flex: 1,
      backgroundColor: colors.overlay,
      justifyContent: 'center',
      padding: spacing.xl,
    },
    dialog: {
      backgroundColor: colors.surface,
      borderRadius: radius.xl,
      padding: spacing.xl,
      gap: spacing.lg,
    },
    title: { ...typography.heading, color: colors.text },
    error: { ...typography.caption, color: colors.danger },
    actions: { flexDirection: 'row', gap: spacing.md },
    action: { flex: 1 },
  });
