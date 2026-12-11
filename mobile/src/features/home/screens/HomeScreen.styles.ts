import { StyleSheet } from 'react-native';

import type { Theme } from '@/theme';

export const createStyles = ({ colors, spacing, typography }: Theme) =>
  StyleSheet.create({
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingTop: spacing.md,
      paddingBottom: spacing.xl,
    },
    greeting: { ...typography.overline, color: colors.primary },
    title: { ...typography.title, color: colors.text },
    avatarPressed: { opacity: 0.7 },
    actions: { gap: spacing.lg },
    cardRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
    cardText: { flex: 1, gap: spacing.xxs },
    cardTitle: { ...typography.subheading, color: colors.text },
    cardSubtitle: { ...typography.caption, color: colors.textSecondary },
  });
