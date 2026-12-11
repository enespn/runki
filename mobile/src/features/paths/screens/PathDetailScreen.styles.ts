import { StyleSheet } from 'react-native';

import type { Theme } from '@/theme';

const MAP_HEIGHT = 340;

export const createStyles = ({ colors, spacing, radius, typography, shadows }: Theme) =>
  StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.background },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
    mapWrap: { height: MAP_HEIGHT, backgroundColor: colors.surfaceAlt },
    backButton: {
      position: 'absolute',
      left: spacing.lg,
      width: 44,
      height: 44,
      borderRadius: radius.pill,
      backgroundColor: colors.surface,
      alignItems: 'center',
      justifyContent: 'center',
      ...shadows.md,
    },
    sheet: {
      marginTop: -spacing.xl,
      backgroundColor: colors.background,
      borderTopLeftRadius: radius.xl,
      borderTopRightRadius: radius.xl,
      padding: spacing.xl,
      gap: spacing.xl,
    },
    titleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
    titleBody: { flex: 1, gap: spacing.xxs },
    title: { ...typography.title, color: colors.text },
    routeLabels: { ...typography.bodyStrong, color: colors.textSecondary },
    iconButton: {
      width: 40,
      height: 40,
      borderRadius: radius.pill,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    actionBlock: { gap: spacing.sm },
    section: { gap: spacing.md },
    sectionTitle: { ...typography.heading, color: colors.text },
    runsCard: { paddingVertical: spacing.xs },
    errorText: { ...typography.body, color: colors.textSecondary },
    
  });
