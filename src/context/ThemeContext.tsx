import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { storage } from '../lib/storage';

export type ThemeChoice = 'system' | 'light' | 'dark';
const ThemeContext = createContext<{ theme: ThemeChoice; setTheme(t: ThemeChoice): void }>({
  theme: 'system',
  setTheme: () => {},
});

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<ThemeChoice>(() => storage.get('hearth.theme', 'system'));
  const touched = useRef(false);
  useEffect(() => {
    storage.set('hearth.theme', theme);
    const root = document.documentElement;
    // Leave the host's own theme alone until the person picks one here.
    if (theme === 'system' && !touched.current) return;
    touched.current = true;
    if (theme === 'system') root.removeAttribute('data-theme');
    else root.setAttribute('data-theme', theme);
  }, [theme]);
  return <ThemeContext.Provider value={{ theme, setTheme }}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => useContext(ThemeContext);
