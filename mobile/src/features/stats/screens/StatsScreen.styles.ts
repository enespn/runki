import { StyleSheet } from 'react-native';

import type { Theme } from '@/theme';

export const createStyles = ({ colors, spacing, typography }: Theme) =>
  StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.background },
    padded: { paddingHorizontal: spacing.lg },
    content: { padding: spacing.lg, gap: spacing.lg, paddingBottom: spacing.xxxl },
    title: { ...typography.title, color: colors.text, paddingTop: spacing.md },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    error: { ...typography.caption, color: colors.danger },
    grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
    linkRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
    linkText: { ...typography.subheading, color: colors.text, flex: 1 },
  });
