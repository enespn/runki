import { StyleSheet } from 'react-native';

import type { Theme } from '@/theme';

export const createStyles = ({ colors, spacing, radius, typography, shadows }: Theme) =>
  StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.background },
    content: { paddingHorizontal: spacing.xl, gap: spacing.xl },
    header: { alignItems: 'center', gap: spacing.sm },
    badge: {
      width: 72,
      height: 72,
      borderRadius: radius.pill,
      backgroundColor: colors.primarySoft,
      alignItems: 'center',
      justifyContent: 'center',
    },
    badgeDone: { backgroundColor: colors.primary, ...shadows.glow },
    headline: { ...typography.title, color: colors.text, textAlign: 'center' },
    subline: { ...typography.body, color: colors.textSecondary, textAlign: 'center' },
    statsCard: { gap: spacing.lg, padding: spacing.xl },
    statRow: { flexDirection: 'row', gap: spacing.md },
    progressCard: { gap: spacing.md },
    progressTitle: { ...typography.subheading, color: colors.text },
    progressHint: { ...typography.caption, color: colors.textMuted },
    statusRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm },
    statusText: { ...typography.body, color: colors.textSecondary },
    noticeCard: { gap: spacing.xs, borderColor: colors.warning },
    noticeTitle: { ...typography.bodyStrong, color: colors.text },
    noticeText: { ...typography.body, color: colors.textSecondary },
    actions: { gap: spacing.xs },
  });
