export const THEME_COLORS = {
  primary: "#2196F3",
  primarySecondary: "#64B5F6",
  primaryDark: "#1976D2",
  primarySoft: "#E3F2FD",
  backgroundMain: "#F5F9FF",
  surface: "#FFFFFF",
  textPrimary: "#263445",
  textSecondary: "#8291A5",
  border: "#E3EAF2",
} as const;

export type ThemeColorKey = keyof typeof THEME_COLORS;
