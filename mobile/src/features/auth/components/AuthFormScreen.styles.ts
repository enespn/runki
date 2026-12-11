import { StyleSheet } from 'react-native';

import type { Theme } from '@/theme';

export const createStyles = ({ colors, spacing, radius, typography }: Theme) =>
  StyleSheet.create({
    content: { flex: 1, gap: spacing.xl, paddingTop: spacing.md, paddingBottom: spacing.xxl },
    back: {
      width: 44,
      height: 44,
      borderRadius: radius.lg,
      backgroundColor: colors.surface,
      alignItems: 'center',
      justifyContent: 'center',
    },
    heading: { gap: spacing.sm },
    title: { ...typography.display, color: colors.text },
    subtitle: { ...typography.subheading, color: colors.textSecondary, fontWeight: '400' },
    errorBox: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
      padding: spacing.md,
      borderRadius: radius.md,
      backgroundColor: colors.dangerSoft,
    },
    errorText: { ...typography.caption, color: colors.danger, flex: 1 },
    form: { gap: spacing.lg },
    footer: { gap: spacing.sm },
  });
