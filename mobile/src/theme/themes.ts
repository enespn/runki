import { darkColors, lightColors, type ColorPalette } from './colors';
import { radius } from './radius';
import { shadows } from './shadows';
import { spacing } from './spacing';
import { typography } from './typography';

export type Theme = {
  isDark: boolean;
  colors: ColorPalette;
  spacing: typeof spacing;
  radius: typeof radius;
  typography: typeof typography;
  shadows: typeof shadows;
};

export const lightTheme: Theme = {
  isDark: false,
  colors: lightColors,
  spacing,
  radius,
  typography,
  shadows,
};

export const darkTheme: Theme = {
  isDark: true,
  colors: darkColors,
  spacing,
  radius,
  typography,
  shadows,
};

