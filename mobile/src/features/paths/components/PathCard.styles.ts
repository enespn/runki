import { StyleSheet } from 'react-native';

import type { Theme } from '@/theme';

export const createStyles = ({ colors, spacing, radius, typography, shadows }: Theme) =>
  StyleSheet.create({
    header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
    titleBlock: { flex: 1, gap: spacing.xxs },
    name: { ...typography.heading, color: colors.text },
    labels: { ...typography.caption, color: colors.textSecondary },
    deleteButton: {
      width: 36,
      height: 36,
      borderRadius: radius.pill,
      backgroundColor: colors.surfaceAlt,
      alignItems: 'center',
      justifyContent: 'center',
    },
    playButton: {
      width: 44,
      height: 44,
      borderRadius: radius.pill,
      backgroundColor: colors.primary,
      alignItems: 'center',
      justifyContent: 'center',
      ...shadows.glow,
    },
    progress: { marginTop: spacing.lg, gap: spacing.sm },
    stats: { flexDirection: 'row', justifyContent: 'space-between' },
    statLabel: { ...typography.caption, color: colors.textMuted },
    statValue: { ...typography.bodyStrong, color: colors.text },
    percent: { ...typography.bodyStrong, color: colors.primary },
  });
