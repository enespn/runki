import { StyleSheet } from 'react-native';

import type { Theme } from '@/theme';

export const createStyles = ({ colors, spacing, radius, typography }: Theme) =>
  StyleSheet.create({
    card: { flexBasis: '47%', flexGrow: 1, gap: spacing.xs },
    iconWrap: {
      width: 32,
      height: 32,
      borderRadius: radius.pill,
      backgroundColor: colors.primarySoft,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: spacing.xs,
    },
    value: { ...typography.title, color: colors.text },
    label: { ...typography.caption, color: colors.textSecondary },
  });
