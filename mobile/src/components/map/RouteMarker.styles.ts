import { StyleSheet } from 'react-native';

import type { Theme } from '@/theme';

export const createStyles = ({ colors }: Theme) =>
  StyleSheet.create({
    wrap: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
    halo: { position: 'absolute', width: 36, height: 36, borderRadius: 18, opacity: 0.25 },
    pulse: { position: 'absolute', width: 36, height: 36, borderRadius: 18 },
    dot: {
      width: 18,
      height: 18,
      borderRadius: 9,
      borderWidth: 3,
      borderColor: colors.surface,
    },
    dotLarge: { width: 22, height: 22, borderRadius: 11 },
  });
