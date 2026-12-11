import { StyleSheet } from 'react-native';

import type { Theme } from '@/theme';

export const createStyles = ({ colors, spacing, radius, typography, shadows }: Theme) =>
  StyleSheet.create({
    container: {
      backgroundColor: colors.surface,
      borderRadius: radius.lg,
      borderWidth: 1,
      borderColor: colors.border,
      maxHeight: 280,
      overflow: 'hidden',
      ...shadows.md,
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
      paddingHorizontal: spacing.lg,
      paddingVertical: spacing.md,
    },
    rowPressed: { backgroundColor: colors.surfaceAlt },
    rowBorder: { borderBottomWidth: 1, borderBottomColor: colors.border },
    rowText: { flex: 1, gap: spacing.xxs },
    name: { ...typography.bodyStrong, color: colors.text },
    label: { ...typography.caption, color: colors.textSecondary },
    status: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
      padding: spacing.lg,
    },
    statusText: { ...typography.body, color: colors.textSecondary, flex: 1 },
  });
