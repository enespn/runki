import { StyleSheet } from 'react-native';

import type { Theme } from '@/theme';

export const createStyles = ({ colors, spacing, radius, typography }: Theme) =>
  StyleSheet.create({
    wrapper: { gap: spacing.xs },
    label: { ...typography.caption, color: colors.textSecondary },
    input: {
      ...typography.body,
      minHeight: 52,
      borderRadius: radius.lg,
      borderWidth: 1.5,
      borderColor: colors.border,
      backgroundColor: colors.surface,
      color: colors.text,
      paddingHorizontal: spacing.lg,
    },
    inputFocused: { borderColor: colors.primary },
    inputError: { borderColor: colors.danger },
    hint: { ...typography.caption, color: colors.textMuted },
    error: { ...typography.caption, color: colors.danger },
  });
