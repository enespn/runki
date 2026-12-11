import { StyleSheet } from 'react-native';

import type { Theme } from '@/theme';

export const createStyles = ({ colors, spacing, typography }: Theme) =>
  StyleSheet.create({
    title: { ...typography.title, color: colors.text, paddingTop: spacing.md, paddingBottom: spacing.lg },
    list: { gap: spacing.md, paddingBottom: spacing.xl, flexGrow: 1 },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  });
