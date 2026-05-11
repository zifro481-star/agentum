import { Stack } from "expo-router";
import React from "react";
import { useTheme } from "@/hooks/useTheme";

export default function SharedProfileLayout() {
  const { colors } = useTheme();

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.background },
        headerTintColor: colors.foreground,
        headerTitleStyle: { fontWeight: "700" as const },
        headerShadowVisible: false,
        headerBackTitle: "Назад",
      }}
    >
      <Stack.Screen name="edit" options={{ title: "Редактировать" }} />
      <Stack.Screen name="change-password" options={{ title: "Смена пароля" }} />
      <Stack.Screen name="telegram" options={{ title: "Telegram" }} />
      <Stack.Screen name="max" options={{ title: "MAX" }} />
    </Stack>
  );
}
