import { StyleSheet } from 'react-native';

import type { Theme } from '@/theme';

export const createStyles = ({ colors, spacing }: Theme) =>
  StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.background },
    top: {
      position: 'absolute',
      left: spacing.lg,
      right: spacing.lg,
      gap: spacing.sm,
    },
    bottom: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  });
