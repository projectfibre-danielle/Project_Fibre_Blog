import React, { createContext, useContext, useEffect, useState } from 'react';

export type ThemeMode = 'day' | 'night';
export type UiTheme = 'brand' | 'kraken';

const THEME_STORAGE_KEY = 'project_fibre_theme_v1';
const UI_THEME_STORAGE_KEY = 'project_fibre_ui_theme_v1';

interface ThemeContextValue {
  theme: ThemeMode;
  uiTheme: UiTheme;
  isNight: boolean;
  isKraken: boolean;
  setTheme: (mode: ThemeMode) => void;
  toggleTheme: () => void;
  setUiTheme: (ui: UiTheme) => void;
  toggleUiTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

function getInitialTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'day';
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark' || saved === 'night') return 'night';
    if (saved === 'light' || saved === 'day') return 'day';
  } catch {
    // Ignore storage read errors
  }
  return document.documentElement.classList.contains('dark') ? 'night' : 'day';
}

function getInitialUiTheme(): UiTheme {
  if (typeof window === 'undefined') return 'brand';
  try {
    const saved = window.localStorage.getItem(UI_THEME_STORAGE_KEY);
    if (saved === 'kraken') return 'kraken';
    if (saved === 'brand') return 'brand';
  } catch {
    // Ignore storage read errors
  }
  return document.documentElement.getAttribute('data-ui') === 'kraken'
    ? 'kraken'
    : 'brand';
}

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [theme, setTheme] = useState<ThemeMode>(getInitialTheme);
  const [uiTheme, setUiTheme] = useState<UiTheme>(getInitialUiTheme);

  useEffect(() => {
    const isDark = theme === 'night';
    const root = document.documentElement;
    root.classList.toggle('dark', isDark);
    root.setAttribute('data-theme', theme);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, isDark ? 'dark' : 'light');
    } catch {
      // Ignore storage write errors
    }
  }, [theme]);

  useEffect(() => {
    const root = document.documentElement;
    if (uiTheme === 'kraken') {
      root.setAttribute('data-ui', 'kraken');
    } else {
      root.removeAttribute('data-ui');
    }
    try {
      window.localStorage.setItem(UI_THEME_STORAGE_KEY, uiTheme);
    } catch {
      // Ignore storage write errors
    }
  }, [uiTheme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'day' ? 'night' : 'day'));
  };

  const toggleUiTheme = () => {
    setUiTheme((prev) => (prev === 'brand' ? 'kraken' : 'brand'));
  };

  return (
    <ThemeContext.Provider
      value={{
        theme,
        uiTheme,
        isNight: theme === 'night',
        isKraken: uiTheme === 'kraken',
        setTheme,
        toggleTheme,
        setUiTheme,
        toggleUiTheme,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return ctx;
}
