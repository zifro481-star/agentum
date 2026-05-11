import { Stack } from "expo-router";
import React from "react";
import { useTheme } from "@/hooks/useTheme";

export default function ServiceLayout() {
  const { colors } = useTheme();

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.background },
        headerTintColor: colors.foreground,
        headerTitleStyle: { fontWeight: "700" as const },
        headerShadowVisible: false,
        headerBackTitle: "Назад",
        headerBackVisible: true,
      }}
    >
      <Stack.Screen name="index" options={{ title: "Сервис" }} />
      <Stack.Screen name="ai-chat" options={{ title: "ИИ-помощник" }} />
      <Stack.Screen name="lawyer" options={{ title: "Вопрос юристу" }} />
      <Stack.Screen name="learning" options={{ title: "Обучение" }} />
      <Stack.Screen name="materials" options={{ title: "Материалы" }} />
      <Stack.Screen name="messages" options={{ title: "Сообщения" }} />
      <Stack.Screen name="referrals" options={{ title: "Рефералы" }} />
      <Stack.Screen name="vacancies" options={{ title: "Вакансии" }} />
      <Stack.Screen name="announcements" options={{ title: "Объявления" }} />
      <Stack.Screen name="contract" options={{ title: "Партнёрское соглашение" }} />
      <Stack.Screen name="conversation" options={{ title: "Диалог" }} />
    </Stack>
  );
}
