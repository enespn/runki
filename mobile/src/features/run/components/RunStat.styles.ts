import { StyleSheet } from 'react-native';

import type { Theme } from '@/theme';

export const createStyles = ({ colors, spacing, typography }: Theme) =>
  StyleSheet.create({
    wrap: { flex: 1, gap: spacing.xxs },
    heroWrap: { alignItems: 'center', gap: spacing.xxs },
    label: { ...typography.overline, color: colors.textMuted },
    value: {
      ...typography.title,
      color: colors.text,
      fontVariant: ['tabular-nums'],
    },
    unit: { ...typography.subheading, color: colors.textSecondary },
    heroValue: {
      fontSize: 76,
      lineHeight: 82,
      fontWeight: '800',
      letterSpacing: -2,
      color: colors.text,
      fontVariant: ['tabular-nums'],
    },
    heroUnit: {
      ...typography.heading,
      color: colors.textSecondary,
      letterSpacing: 0,
    },
  });
