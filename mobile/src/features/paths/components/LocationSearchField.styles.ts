import { StyleSheet } from 'react-native';

import type { Theme } from '@/theme';

export const createStyles = ({ colors, spacing, radius, typography, shadows }: Theme) =>
  StyleSheet.create({
    container: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
      backgroundColor: colors.surface,
      borderRadius: radius.lg,
      borderWidth: 1.5,
      borderColor: colors.border,
      paddingHorizontal: spacing.md,
      minHeight: 56,
      ...shadows.md,
    },
    containerActive: { borderColor: colors.primary },
    dot: { width: 12, height: 12, borderRadius: radius.pill },
    body: { flex: 1, paddingVertical: spacing.xs },
    label: { ...typography.overline, color: colors.textMuted },
    input: {
      ...typography.bodyStrong,
      color: colors.text,
      padding: 0,
      minHeight: 22,
    },
    clear: {
      width: 28,
      height: 28,
      borderRadius: radius.pill,
      backgroundColor: colors.surfaceAlt,
      alignItems: 'center',
      justifyContent: 'center',
    },
  });
