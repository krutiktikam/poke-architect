import { createContext } from 'react';

export type Theme = 'light' | 'dark';

export interface ThemeContextType {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
}

export const THEME_STORAGE_KEY = 'pa-theme';

// switch to 'light' after UX-E
export const DEFAULT_THEME: Theme = 'dark';

export const ThemeContextInstance = createContext<ThemeContextType | undefined>(undefined);
