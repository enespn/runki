import { StyleSheet } from 'react-native';

import type { Theme } from '@/theme';

export const createStyles = ({ colors, spacing, radius, typography, shadows }: Theme) =>
  StyleSheet.create({
    center: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.background,
    },
    content: {
      flex: 1,
      justifyContent: 'space-between',
      paddingBottom: spacing.xl,
    },
    hero: { flex: 1, justifyContent: 'center', gap: spacing.lg },
    logo: {
      width: 72,
      height: 72,
      borderRadius: radius.xl,
      backgroundColor: colors.primary,
      alignItems: 'center',
      justifyContent: 'center',
      ...shadows.glow,
    },
    overline: { ...typography.overline, color: colors.primary },
    title: { ...typography.display, color: colors.text },
    subtitle: {
      ...typography.subheading,
      color: colors.textSecondary,
      fontWeight: '400',
    },
    footer: { gap: spacing.md },
    errorBox: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
      padding: spacing.md,
      borderRadius: radius.md,
      backgroundColor: colors.dangerSoft,
    },
    errorText: { ...typography.caption, color: colors.danger, flex: 1 },
  });
