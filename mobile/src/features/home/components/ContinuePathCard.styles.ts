import { StyleSheet } from 'react-native';

import type { Theme } from '@/theme';

export const createStyles = ({ colors, spacing, radius, typography, shadows }: Theme) =>
  StyleSheet.create({
    card: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
      gap: spacing.lg,
      ...shadows.glow,
    },
    overline: { ...typography.overline, color: colors.onPrimary, opacity: 0.8 },
    name: { ...typography.heading, color: colors.onPrimary },
    labels: { ...typography.caption, color: colors.onPrimary, opacity: 0.85 },
    track: {
      height: 8,
      borderRadius: radius.pill,
      backgroundColor: 'rgba(255,255,255,0.3)',
      overflow: 'hidden',
    },
    fill: {
      height: '100%',
      borderRadius: radius.pill,
      backgroundColor: colors.onPrimary,
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    stat: { ...typography.bodyStrong, color: colors.onPrimary },
    cta: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
    ctaText: { ...typography.bodyStrong, color: colors.onPrimary },
  });
