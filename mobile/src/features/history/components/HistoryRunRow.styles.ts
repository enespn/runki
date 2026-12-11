import { StyleSheet } from 'react-native';

import type { Theme } from '@/theme';

export const createStyles = ({ colors, spacing, typography }: Theme) =>
  StyleSheet.create({
    row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
    body: { flex: 1, gap: spacing.xxs },
    date: { ...typography.overline, color: colors.textSecondary },
    title: { ...typography.subheading, color: colors.text },
    meta: { ...typography.caption, color: colors.textSecondary },
    distance: { ...typography.subheading, color: colors.primary },
  });
