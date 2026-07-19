export type ThemeMode = "light" | "dark";

export interface ThemeColors {
  /** App/screen background */
  background: string;
  /** Elevated surfaces: cards, headers, sections */
  surface: string;
  /** Subtle fill (search bars, inactive chips) */
  surfaceMuted: string;
  /** Primary text */
  text: string;
  /** Secondary text */
  textSecondary: string;
  /** Muted / tertiary text */
  textMuted: string;
  /** Hairline borders */
  border: string;
  /** Stronger borders (inputs, chips) */
  borderStrong: string;
  /** Brand color */
  primary: string;
  /** Tint background for primary chips/badges */
  primarySoft: string;
  /** Tab bar background */
  tabBar: string;
  /** Inactive tab / icon color */
  tabInactive: string;
  /** Danger color */
  danger: string;
}

export const lightColors: ThemeColors = {
  background: "#f5f7fa",
  surface: "#ffffff",
  surfaceMuted: "#f0f2f5",
  text: "#111111",
  textSecondary: "#555555",
  textMuted: "#888888",
  border: "#f0f0f0",
  borderStrong: "#dddddd",
  primary: "#1976D2",
  primarySoft: "#E3F2FD",
  tabBar: "#ffffff",
  tabInactive: "#9E9E9E",
  danger: "#d32f2f",
};

export const darkColors: ThemeColors = {
  background: "#121212",
  surface: "#1e1e1e",
  surfaceMuted: "#2a2a2a",
  text: "#f5f5f5",
  textSecondary: "#c7c7c7",
  textMuted: "#9a9a9a",
  border: "#2a2a2a",
  borderStrong: "#3a3a3a",
  primary: "#64B5F6",
  primarySoft: "#1c3a52",
  tabBar: "#1e1e1e",
  tabInactive: "#8a8a8a",
  danger: "#ef5350",
};

export const palettes: Record<ThemeMode, ThemeColors> = {
  light: lightColors,
  dark: darkColors,
};
