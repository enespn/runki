import { StyleSheet } from 'react-native';

import type { Theme } from '@/theme';

export const CHART_HEIGHT = 120;

export const createStyles = ({ colors, spacing, radius, typography }: Theme) =>
  StyleSheet.create({
    card: { gap: spacing.lg },
    header: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
    title: { ...typography.subheading, color: colors.text },
    subtitle: { ...typography.caption, color: colors.textSecondary },
    chart: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.xs },
    column: { flex: 1, alignItems: 'center', gap: spacing.xs },
    barArea: { height: CHART_HEIGHT, width: '100%', justifyContent: 'flex-end', alignItems: 'center' },
    bar: { width: '70%', borderRadius: radius.sm, backgroundColor: colors.primarySoft },
    barLatest: { width: '85%', backgroundColor: colors.primary },
    axis: { ...typography.overline, letterSpacing: 0, color: colors.textMuted, width: 44, textAlign: 'center' },
  });
