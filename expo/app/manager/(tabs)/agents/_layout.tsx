import React from "react";
import { Stack } from "expo-router";
import { useTheme } from "@/hooks/useTheme";

export default function ManagerAgentsLayout() {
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
      <Stack.Screen name="index" options={{ title: "Партнёры" }} />
      <Stack.Screen name="[id]" options={{ title: "Партнёр" }} />
    </Stack>
  );
}
