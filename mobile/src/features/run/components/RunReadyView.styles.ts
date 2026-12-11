import { StyleSheet } from 'react-native';

import type { Theme } from '@/theme';

export const createStyles = ({ colors, spacing, radius, typography, shadows }: Theme) =>
  StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.background },
    content: { paddingHorizontal: spacing.xl, gap: spacing.xl },
    close: {
      width: 44,
      height: 44,
      borderRadius: radius.pill,
      backgroundColor: colors.surface,
      alignItems: 'center',
      justifyContent: 'center',
      ...shadows.sm,
    },
    header: { gap: spacing.xs },
    overline: { ...typography.overline, color: colors.primary },
    title: { ...typography.display, color: colors.text },
    labels: { ...typography.bodyStrong, color: colors.textSecondary },
    progressCard: { gap: spacing.md },
    progressText: { ...typography.title, color: colors.text },
    progressSuffix: { ...typography.subheading, color: colors.textMuted },
    progressHint: { ...typography.caption, color: colors.textMuted },
    warning: { ...typography.caption, color: colors.warning },
    startButton: { minHeight: 76, borderRadius: radius.xl },
  });
