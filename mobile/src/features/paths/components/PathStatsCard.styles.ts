import { StyleSheet } from 'react-native';

import type { Theme } from '@/theme';

export const createStyles = ({ colors, spacing, radius, typography }: Theme) =>
  StyleSheet.create({
    card: { gap: spacing.lg },
    topRow: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
    big: { ...typography.title, color: colors.text },
    bigSuffix: { ...typography.subheading, color: colors.textSecondary },
    percent: { ...typography.heading, color: colors.primary },
    grid: { flexDirection: 'row', justifyContent: 'space-between' },
    stat: { gap: spacing.xxs },
    statLabel: { ...typography.caption, color: colors.textMuted },
    statValue: { ...typography.bodyStrong, color: colors.text },
    badge: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
      backgroundColor: colors.primarySoft,
      borderRadius: radius.lg,
      padding: spacing.md,
    },
    badgeTitle: { ...typography.bodyStrong, color: colors.primary },
    badgeText: { ...typography.caption, color: colors.textSecondary },
    badgeBody: { flex: 1 },
  });
