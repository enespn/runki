import { StyleSheet } from 'react-native';

import type { Theme } from '@/theme';

export const createStyles = ({ colors, spacing, radius, typography }: Theme) =>
  StyleSheet.create({
    container: {
      alignItems: 'center',
      justifyContent: 'center',
      padding: spacing.xxl,
      gap: spacing.md,
    },
    iconWrap: {
      width: 72,
      height: 72,
      borderRadius: radius.pill,
      backgroundColor: colors.primarySoft,
      alignItems: 'center',
      justifyContent: 'center',
    },
    title: { ...typography.heading, color: colors.text, textAlign: 'center' },
    message: { ...typography.body, color: colors.textSecondary, textAlign: 'center' },
    action: { alignSelf: 'stretch', marginTop: spacing.sm },
  });
