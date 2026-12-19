export type ThemeName = 'obsidian' | 'swissPaper' | 'pureOled';

export interface ThemeColors {
  background: string;
  backgroundGradient: [string, string, string];
  surface: string;
  surfaceElevated: string;
  surfaceSubtle: string;
  border: string;
  borderStrong: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  warmer: string;
  warmerMild: string;
  warmerSoft: string;
  cooler: string;
  coolerSoft: string;
  same: string;
  sameSoft: string;
  accent: string;
  accentText: string;
  pillActiveBg: string;
  pillActiveText: string;
  chartBar: string;
  chartBarActive: string;
  skeletonBase: string;
  skeletonHighlight: string;
  sheetHandle: string;
  statusBarStyle: 'light' | 'dark';
}

export interface ThemeTokens {
  name: ThemeName;
  label: string;
  colors: ThemeColors;
  spacing: {
    xs: number;
    sm: number;
    md: number;
    lg: number;
    xl: number;
    xxl: number;
  };
  radii: {
    sm: number;
    md: number;
    lg: number;
    xl: number;
    pill: number;
  };
  typography: {
    displayFont: string;
    bodyRegular: string;
    bodyMedium: string;
    bodySemiBold: string;
    bodyBold: string;
  };
}

const SHARED_SPACING = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

const SHARED_RADII = {
  sm: 8,
  md: 14,
  lg: 18,
  xl: 26,
  pill: 999,
};

const SHARED_TYPOGRAPHY = {
  displayFont: 'Anton_400Regular',
  bodyRegular: 'Inter_400Regular',
  bodyMedium: 'Inter_500Medium',
  bodySemiBold: 'Inter_600SemiBold',
  bodyBold: 'Inter_700Bold',
};

export const THEMES: Record<ThemeName, ThemeTokens> = {
  obsidian: {
    name: 'obsidian',
    label: 'Obsidian',
    colors: {
      background: '#0B0C16',
      backgroundGradient: ['#11152A', '#0D0E1B', '#08080F'],
      surface: 'rgba(255, 255, 255, 0.055)',
      surfaceElevated: '#12131F',
      surfaceSubtle: 'rgba(255, 255, 255, 0.035)',
      border: 'rgba(255, 255, 255, 0.08)',
      borderStrong: 'rgba(255, 255, 255, 0.16)',
      textPrimary: '#F7F8FC',
      textSecondary: '#A2A6B8',
      textMuted: '#6D7185',
      warmer: '#E84C3D',
      warmerMild: '#E5A033',
      warmerSoft: 'rgba(232, 76, 61, 0.16)',
      cooler: '#7C65FF',
      coolerSoft: 'rgba(124, 101, 255, 0.18)',
      same: '#D8DBE8',
      sameSoft: 'rgba(216, 219, 232, 0.12)',
      accent: '#7C65FF',
      accentText: '#FFFFFF',
      pillActiveBg: '#F7F8FC',
      pillActiveText: '#0B0C16',
      chartBar: 'rgba(255, 255, 255, 0.18)',
      chartBarActive: '#E84C3D',
      skeletonBase: '#171929',
      skeletonHighlight: '#24273D',
      sheetHandle: 'rgba(255, 255, 255, 0.24)',
      statusBarStyle: 'light',
    },
    spacing: SHARED_SPACING,
    radii: SHARED_RADII,
    typography: SHARED_TYPOGRAPHY,
  },
  swissPaper: {
    name: 'swissPaper',
    label: 'Swiss Paper',
    colors: {
      background: '#F6F3EC',
      backgroundGradient: ['#F5E5DA', '#F7F4ED', '#F5F2EB'],
      surface: 'rgba(17, 19, 24, 0.045)',
      surfaceElevated: '#F8F6F0',
      surfaceSubtle: 'rgba(17, 19, 24, 0.03)',
      border: 'rgba(17, 19, 24, 0.08)',
      borderStrong: 'rgba(17, 19, 24, 0.15)',
      textPrimary: '#111318',
      textSecondary: '#585A63',
      textMuted: '#8B8D96',
      warmer: '#C23321',
      warmerMild: '#BA8022',
      warmerSoft: 'rgba(194, 51, 33, 0.11)',
      cooler: '#4A5FD9',
      coolerSoft: 'rgba(74, 95, 217, 0.11)',
      same: '#9E7322',
      sameSoft: 'rgba(158, 115, 34, 0.12)',
      accent: '#C23321',
      accentText: '#FFFFFF',
      pillActiveBg: '#12151C',
      pillActiveText: '#FFFFFF',
      chartBar: 'rgba(17, 19, 24, 0.15)',
      chartBarActive: '#C23321',
      skeletonBase: '#EAE4D8',
      skeletonHighlight: '#F4F0E7',
      sheetHandle: 'rgba(17, 19, 24, 0.18)',
      statusBarStyle: 'dark',
    },
    spacing: SHARED_SPACING,
    radii: SHARED_RADII,
    typography: SHARED_TYPOGRAPHY,
  },
  pureOled: {
    name: 'pureOled',
    label: 'Pure OLED',
    colors: {
      background: '#000000',
      backgroundGradient: ['#000000', '#000000', '#030306'],
      surface: '#0C0C10',
      surfaceElevated: '#0A0A0D',
      surfaceSubtle: '#08080A',
      border: 'rgba(255, 255, 255, 0.12)',
      borderStrong: 'rgba(255, 255, 255, 0.24)',
      textPrimary: '#FFFFFF',
      textSecondary: '#A4A4B0',
      textMuted: '#686875',
      warmer: '#FF453A',
      warmerMild: '#F0A92E',
      warmerSoft: 'rgba(255, 69, 58, 0.18)',
      cooler: '#8570FF',
      coolerSoft: 'rgba(133, 112, 255, 0.20)',
      same: '#FFFFFF',
      sameSoft: 'rgba(255, 255, 255, 0.12)',
      accent: '#FFFFFF',
      accentText: '#000000',
      pillActiveBg: '#FFFFFF',
      pillActiveText: '#000000',
      chartBar: 'rgba(255, 255, 255, 0.22)',
      chartBarActive: '#FF453A',
      skeletonBase: '#111116',
      skeletonHighlight: '#1E1E26',
      sheetHandle: 'rgba(255, 255, 255, 0.30)',
      statusBarStyle: 'light',
    },
    spacing: SHARED_SPACING,
    radii: SHARED_RADII,
    typography: SHARED_TYPOGRAPHY,
  },
};

export const THEME_ORDER: ThemeName[] = ['obsidian', 'swissPaper', 'pureOled'];

export function themeNameToIndex(name: ThemeName): number {
  const idx = THEME_ORDER.indexOf(name);
  return idx === -1 ? 0 : idx;
}
