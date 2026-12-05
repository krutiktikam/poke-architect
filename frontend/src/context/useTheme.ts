import { useContext } from 'react';
import { ThemeContextInstance } from './ThemeContext.types';
import type { ThemeContextType } from './ThemeContext.types';

export const useTheme = (): ThemeContextType => {
  const context = useContext(ThemeContextInstance);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};

export default useTheme;
