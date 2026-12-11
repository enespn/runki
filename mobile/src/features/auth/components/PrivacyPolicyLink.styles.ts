import { StyleSheet } from 'react-native';

import type { Theme } from '@/theme';

export const createStyles = ({ colors, spacing, typography }: Theme) =>
  StyleSheet.create({
    link: { alignSelf: 'center', paddingVertical: spacing.sm },
    text: { ...typography.caption, color: colors.textMuted, textDecorationLine: 'underline' },
  });
