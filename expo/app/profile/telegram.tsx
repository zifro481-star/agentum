import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { Stack } from "expo-router";
import { Clock } from "lucide-react-native";
import { useTheme } from "@/hooks/useTheme";

export default function TelegramScreen() {
  const { colors } = useTheme();

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Stack.Screen options={{ title: "Telegram" }} />
      <View style={styles.centered}>
        <View style={[styles.iconCircle, { backgroundColor: "#0088cc15" }]}>
          <Clock size={40} color="#0088cc" />
        </View>
        <Text style={[styles.title, { color: colors.foreground }]}>Будет позже</Text>
        <Text style={[styles.desc, { color: colors.mutedForeground }]}>
          Подключение Telegram находится в разработке
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  centered: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 40 },
  iconCircle: { width: 80, height: 80, borderRadius: 40, alignItems: "center", justifyContent: "center", marginBottom: 20 },
  title: { fontSize: 22, fontWeight: "800" as const, marginBottom: 8, textAlign: "center" },
  desc: { fontSize: 14, textAlign: "center", lineHeight: 20 },
});
