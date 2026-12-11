import { StyleSheet } from 'react-native';

import type { Theme } from '@/theme';

export const createStyles = ({ colors, spacing, radius, typography }: Theme) =>
  StyleSheet.create({
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
      paddingTop: spacing.md,
      paddingBottom: spacing.xl,
    },
    back: {
      width: 40,
      height: 40,
      borderRadius: radius.pill,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    title: { ...typography.title, color: colors.text },
    profileCard: { alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.xxl },
    name: { ...typography.heading, color: colors.text, marginTop: spacing.sm },
    email: { ...typography.body, color: colors.textSecondary },
    actions: { gap: spacing.md, marginTop: spacing.xl },
    hint: { ...typography.caption, color: colors.textMuted, textAlign: 'center' },
  });
