export type ColorPalette = {
  background: string;
  surface: string;
  surfaceAlt: string;
  border: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  primary: string;
  primaryPressed: string;
  primarySoft: string;
  onPrimary: string;
  success: string;
  warning: string;
  danger: string;
  dangerSoft: string;
  tabInactive: string;
  overlay: string;
  markerStart: string;
  markerEnd: string;
  markerCurrent: string;
  routeTrack: string;
  routeProgress: string;
  /** The part of the route added by the run in progress. */
  routeRun: string;
};

// Accent: bold crimson-rose. Neutrals carry a faint warm/rose undertone.
// danger is a red family tone, slightly different from the brand accent.
export const lightColors: ColorPalette = {
  background: '#F8F6F7',
  surface: '#FFFFFF',
  surfaceAlt: '#F0ECEE',
  border: '#E6E0E3',
  text: '#16101A',
  textSecondary: '#514A56',
  textMuted: '#8F8794',
  primary: '#E11D48',
  primaryPressed: '#BE123C',
  primarySoft: '#FFE4EA',
  onPrimary: '#FFFFFF',
  success: '#15803D',
  warning: '#CA8A04',
  danger: '#DC2626',
  dangerSoft: '#FEE2E2',
  tabInactive: '#8F8794',
  overlay: 'rgba(22, 16, 26, 0.5)',
  markerStart: '#16A34A',
  markerEnd: '#2563EB',
  markerCurrent: '#E11D48',
  routeTrack: '#A89DAA',
  routeProgress: '#E11D48',
  routeRun: '#FB7185',
};

export const darkColors: ColorPalette = {
  background: '#0E0A0F',
  surface: '#181219',
  surfaceAlt: '#221A24',
  border: '#2E2431',
  text: '#F7F3F6',
  textSecondary: '#BDB3C0',
  textMuted: '#85798A',
  primary: '#FF4D6D',
  primaryPressed: '#FF7A92',
  primarySoft: '#3D1520',
  onPrimary: '#FFFFFF',
  success: '#4ADE80',
  warning: '#FACC15',
  danger: '#FF6B81',
  dangerSoft: '#3F1520',
  tabInactive: '#85798A',
  overlay: 'rgba(0, 0, 0, 0.65)',
  markerStart: '#4ADE80',
  markerEnd: '#60A5FA',
  markerCurrent: '#FF4D6D',
  routeTrack: '#6B5E70',
  routeProgress: '#BE123C',
  routeRun: '#FF8FA3',
};
