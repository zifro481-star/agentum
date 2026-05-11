import React from "react";
import { Stack } from "expo-router";
import { useTheme } from "@/hooks/useTheme";

export default function ManagerHomeStackLayout() {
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
      <Stack.Screen name="index" options={{ title: "Главная" }} />
    </Stack>
  );
}
