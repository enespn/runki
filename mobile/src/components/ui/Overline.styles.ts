import { StyleSheet } from 'react-native';

import type { Theme } from '@/theme';

export const createStyles = ({ colors, typography }: Theme) =>
  StyleSheet.create({
    text: { ...typography.overline, color: colors.textSecondary },
  });
