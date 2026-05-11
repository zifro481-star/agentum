const Colors = {
  dark: {
    background: "#09090b",
    foreground: "#fafafa",
    card: "#111113",
    border: "#1e1e22",
    muted: "#18181b",
    mutedForeground: "#71717a",
    primary: "#3b82f6",
    primaryForeground: "#ffffff",
    destructive: "#ef4444",
    success: "#22c55e",
    warning: "#f59e0b",
    tint: "#3b82f6",
    tabIconDefault: "#71717a",
    tabIconSelected: "#3b82f6",
    inputBackground: "#18181b",
    inputBorder: "#27272a",
    overlay: "rgba(0,0,0,0.6)",
  },
  light: {
    background: "#ffffff",
    foreground: "#09090b",
    card: "#f8f8fa",
    border: "#e4e4e7",
    muted: "#f1f1f5",
    mutedForeground: "#71717a",
    primary: "#2563eb",
    primaryForeground: "#ffffff",
    destructive: "#dc2626",
    success: "#16a34a",
    warning: "#d97706",
    tint: "#2563eb",
    tabIconDefault: "#71717a",
    tabIconSelected: "#2563eb",
    inputBackground: "#f1f1f5",
    inputBorder: "#d4d4d8",
    overlay: "rgba(0,0,0,0.3)",
  },
};

export type ThemeColors = typeof Colors.dark;
export type ThemeName = "dark" | "light";

export default Colors;
