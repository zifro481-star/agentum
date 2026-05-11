import { Stack } from "expo-router";
import React from "react";
import { useTheme } from "@/hooks/useTheme";

export default function LeadsLayout() {
  const { colors } = useTheme();

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.background },
        headerTintColor: colors.foreground,
        headerTitleStyle: { fontWeight: "700" as const },
        headerShadowVisible: false,
      }}
    >
      <Stack.Screen name="index" options={{ title: "Лиды" }} />
      <Stack.Screen name="create" options={{ title: "Передать доверителя" }} />
      <Stack.Screen name="[id]" options={{ title: "Лид" }} />
    </Stack>
  );
}
