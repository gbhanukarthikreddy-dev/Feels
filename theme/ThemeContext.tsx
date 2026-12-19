import React, { createContext, useContext, useEffect, useMemo } from 'react';
import {
  interpolateColor,
  SharedValue,
  useSharedValue,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import {
  THEMES,
  ThemeName,
  ThemeTokens,
  themeNameToIndex,
} from './tokens';
import { useAppStore } from '@/store/useAppStore';

export interface ThemeContextValue {
  theme: ThemeTokens;
  themeName: ThemeName;
  setTheme: (name: ThemeName) => void;
  /**
   * 0 = obsidian, 1 = swissPaper, 2 = pureOled
   * Animated smoothly on UI thread via Reanimated for color interpolation.
   */
  themeProgress: SharedValue<number>;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export const THEME_TRANSITION_MS = 340;

export function interpolateThemeColor(
  progress: number,
  colors: readonly [string, string, string]
): string {
  'worklet';
  return interpolateColor(progress, [0, 1, 2], [colors[0], colors[1], colors[2]]);
}

export const THEME_BG_TRIPLES = [
  THEMES.obsidian.colors.background,
  THEMES.swissPaper.colors.background,
  THEMES.pureOled.colors.background,
] as const;

export const THEME_SURFACE_ELEVATED_TRIPLES = [
  THEMES.obsidian.colors.surfaceElevated,
  THEMES.swissPaper.colors.surfaceElevated,
  THEMES.pureOled.colors.surfaceElevated,
] as const;

export const THEME_TEXT_PRIMARY_TRIPLES = [
  THEMES.obsidian.colors.textPrimary,
  THEMES.swissPaper.colors.textPrimary,
  THEMES.pureOled.colors.textPrimary,
] as const;

export const THEME_BORDER_TRIPLES = [
  THEMES.obsidian.colors.border,
  THEMES.swissPaper.colors.border,
  THEMES.pureOled.colors.border,
] as const;

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const themeName = useAppStore((s) => s.theme);
  const setTheme = useAppStore((s) => s.setTheme);
  const themeProgress = useSharedValue(themeNameToIndex(themeName));

  useEffect(() => {
    themeProgress.value = withTiming(themeNameToIndex(themeName), {
      duration: THEME_TRANSITION_MS,
      easing: Easing.out(Easing.cubic),
    });
  }, [themeName, themeProgress]);

  const value = useMemo<ThemeContextValue>(
    () => ({
      theme: THEMES[themeName],
      themeName,
      setTheme,
      themeProgress,
    }),
    [themeName, setTheme, themeProgress]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useThemeContext(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useThemeContext must be used inside ThemeProvider');
  }
  return ctx;
}
