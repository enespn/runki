import { StyleSheet } from 'react-native';

import type { Theme } from '@/theme';

export const createStyles = ({ colors, spacing }: Theme) =>
  StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.background },
    padded: { paddingHorizontal: spacing.xl },
    scrollContent: { flexGrow: 1 },
  });
