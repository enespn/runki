import { StyleSheet } from 'react-native';

import type { Theme } from '@/theme';

export const createStyles = ({ colors, spacing, typography }: Theme) =>
  StyleSheet.create({
    card: { gap: spacing.md, padding: spacing.xl, borderColor: colors.primary },
    title: { ...typography.heading, color: colors.text },
    message: { ...typography.body, color: colors.textSecondary },
    actions: { gap: spacing.xs, marginTop: spacing.xs },
  });
