import { StyleSheet } from 'react-native';

import type { Theme } from '@/theme';

export const createStyles = ({ colors, spacing, typography }: Theme) =>
  StyleSheet.create({
    card: { gap: spacing.md, borderColor: colors.warning },
    row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
    body: { flex: 1, gap: spacing.xxs },
    title: { ...typography.bodyStrong, color: colors.text },
    message: { ...typography.caption, color: colors.textMuted },
  });
