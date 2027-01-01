import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';

import { THEMES, type AppTheme, type AppThemeId } from './theme';

import {
  getAppFontStored,
  getAppThemeStored,
  setAppFontStored,
  setAppThemeStored,
  type FontPref,
} from '@/lib/settings';

type ThemeControl = {
  theme: AppTheme;
  appTheme: AppThemeId;
  setAppTheme: (id: AppThemeId) => void;
  /** 글씨체: 테마대로 / 기본 / 손글씨 */
  fontPref: FontPref;
  setFontPref: (f: FontPref) => void;
};

const ThemeContext = createContext<ThemeControl>({
  theme: THEMES.clean,
  appTheme: 'clean',
  setAppTheme: () => {},
  fontPref: 'theme',
  setFontPref: () => {},
});

function resolveTheme(id: AppThemeId, font: FontPref): AppTheme {
  const base = THEMES[id];
  if (font === 'hand') return { ...base, font: 'hand' };
  if (font === 'basic' && base.font === 'hand') return { ...base, font: 'sans' };
  return base;
}

export function PlannerThemeProvider({ children }: { children: ReactNode }) {
  const system = useColorScheme();
  const [stored, setStored] = useState<AppThemeId | null>(null);
  const [fontPref, setFont] = useState<FontPref>('theme');

  useEffect(() => {
    void getAppThemeStored().then(setStored);
    void getAppFontStored().then(setFont);
  }, []);

  // 고른 적이 없으면 시스템 설정(밝게/어둡게)을 따른다
  const appTheme = stored ?? (system === 'dark' ? 'dark' : 'clean');

  const value = useMemo<ThemeControl>(
    () => ({
      theme: resolveTheme(appTheme, fontPref),
      appTheme,
      setAppTheme: (id) => {
        setStored(id);
        void setAppThemeStored(id);
      },
      fontPref,
      setFontPref: (f) => {
        setFont(f);
        void setAppFontStored(f);
      },
    }),
    [appTheme, fontPref],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

/** 현재 테마 토큰 */
export const useTheme = (): AppTheme => useContext(ThemeContext).theme;
/** 테마·글씨체 상태 + 바꾸기 */
export const useThemeControl = (): ThemeControl => useContext(ThemeContext);
