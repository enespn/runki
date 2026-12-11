import { StyleSheet } from 'react-native';

import type { Theme } from '@/theme';

export const createStyles = ({ colors, spacing, radius, typography, shadows }: Theme) =>
  StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.background },
    mapWrap: { flex: 1, minHeight: 200, backgroundColor: colors.surfaceAlt },
    overlay: {
      position: 'absolute',
      left: spacing.lg,
      right: spacing.lg,
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'flex-start',
    },
    toggles: { flexDirection: 'row', gap: spacing.sm },
    toggle: {
      width: 44,
      height: 44,
      borderRadius: radius.pill,
      backgroundColor: colors.surface,
      alignItems: 'center',
      justifyContent: 'center',
      ...shadows.md,
    },
    toggleOn: { backgroundColor: colors.primary },
    progressChip: {
      position: 'absolute',
      bottom: spacing.xxl,
      alignSelf: 'center',
      paddingHorizontal: spacing.lg,
      paddingVertical: spacing.sm,
      borderRadius: radius.pill,
      backgroundColor: colors.primary,
      ...shadows.md,
    },
    progressChipText: { ...typography.bodyStrong, color: colors.onPrimary },
    panel: {
      marginTop: -spacing.xl,
      backgroundColor: colors.background,
      borderTopLeftRadius: radius.xl,
      borderTopRightRadius: radius.xl,
      paddingHorizontal: spacing.xl,
      paddingTop: spacing.xl,
      gap: spacing.lg,
      ...shadows.md,
    },
    pausedTag: {
      ...typography.overline,
      color: colors.primary,
      alignSelf: 'center',
    },
    statRow: { flexDirection: 'row', gap: spacing.md },
    note: { ...typography.caption, color: colors.warning, textAlign: 'center' },
    controls: { flexDirection: 'row', gap: spacing.md, alignItems: 'center' },
    pauseButton: { height: 64, paddingHorizontal: spacing.xl },
  });
