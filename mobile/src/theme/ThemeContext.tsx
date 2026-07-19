import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import { storage } from "../lib/storage";
import { palettes, type ThemeColors, type ThemeMode } from "./theme";

interface ThemeContextValue {
  mode: ThemeMode;
  colors: ThemeColors;
  isDark: boolean;
  setDark: (dark: boolean) => void;
  toggle: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [mode, setMode] = useState<ThemeMode>("light");

  // Load persisted preference on boot.
  useEffect(() => {
    (async () => {
      const saved = await storage.getTheme();
      if (saved === "dark" || saved === "light") setMode(saved);
    })();
  }, []);

  const setDark = useCallback((dark: boolean) => {
    const next: ThemeMode = dark ? "dark" : "light";
    setMode(next);
    storage.saveTheme(next);
  }, []);

  const toggle = useCallback(() => {
    setMode((prev) => {
      const next: ThemeMode = prev === "dark" ? "light" : "dark";
      storage.saveTheme(next);
      return next;
    });
  }, []);

  const value = useMemo<ThemeContextValue>(
    () => ({
      mode,
      colors: palettes[mode],
      isDark: mode === "dark",
      setDark,
      toggle,
    }),
    [mode, setDark, toggle],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used inside ThemeProvider");
  return ctx;
}
