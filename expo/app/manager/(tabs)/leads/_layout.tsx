import React from "react";
import { Stack } from "expo-router";
import { useTheme } from "@/hooks/useTheme";

export default function ManagerLeadsLayout() {
  const { colors } = useTheme();
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.background },
        headerTintColor: colors.foreground,
        headerShadowVisible: false,
        headerBackTitle: "Назад",
      }}
    >
      <Stack.Screen name="index" options={{ title: "Лиды" }} />
      <Stack.Screen name="[id]" options={{ title: "Лид" }} />
    </Stack>
  );
}
