import { StyleSheet } from 'react-native';

import type { Theme } from '@/theme';

export const createStyles = ({ colors, spacing, radius, typography }: Theme) =>
  StyleSheet.create({
    loading: { padding: spacing.xl, alignItems: 'center' },
    card: { gap: spacing.md, alignItems: 'center', padding: spacing.xl },
    iconWrap: {
      width: 56,
      height: 56,
      borderRadius: radius.pill,
      backgroundColor: colors.primarySoft,
      alignItems: 'center',
      justifyContent: 'center',
    },
    title: { ...typography.heading, color: colors.text, textAlign: 'center' },
    message: { ...typography.body, color: colors.textSecondary, textAlign: 'center' },
    actions: { alignSelf: 'stretch', gap: spacing.xs, marginTop: spacing.sm },
  });
