import { useColorScheme } from "react-native";
import Colors, { type ThemeColors, type ThemeName } from "@/constants/colors";

export function useTheme(): { theme: ThemeName; colors: ThemeColors } {
  const colorScheme = useColorScheme();
  const theme: ThemeName = colorScheme === "light" ? "light" : "dark";
  return { theme, colors: Colors[theme] };
}
