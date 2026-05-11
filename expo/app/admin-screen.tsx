import React, { useCallback } from "react";
import { View, Text, StyleSheet, Pressable, Linking, Alert } from "react-native";
import { ShieldAlert, ExternalLink, LogOut } from "lucide-react-native";
import { useTheme } from "@/hooks/useTheme";
import { useAuth } from "@/contexts/AuthContext";

const WEB_URL = "https://app.agentum.club";

export default function AdminScreen() {
  const { colors } = useTheme();
  const { user, logout, isLoggingOut } = useAuth();

  const handleOpenWeb = useCallback(async () => {
    try {
      const can = await Linking.canOpenURL(WEB_URL);
      if (can) {
        await Linking.openURL(WEB_URL);
      } else {
        Alert.alert("Не удалось открыть", WEB_URL);
      }
    } catch (e) {
      Alert.alert("Ошибка", String(e));
    }
  }, []);

  const handleLogout = useCallback(() => {
    Alert.alert("Выход", "Выйти из аккаунта?", [
      { text: "Отмена", style: "cancel" },
      { text: "Выйти", style: "destructive", onPress: () => logout() },
    ]);
  }, [logout]);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.iconWrap, { backgroundColor: colors.warning + "20" }]}>
        <ShieldAlert size={48} color={colors.warning} />
      </View>
      <Text style={[styles.title, { color: colors.foreground }]}>Используйте веб-версию</Text>
      <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
        {user?.fullName ? `${user.fullName}, ` : ""}для административной работы откройте панель в браузере.
      </Text>

      <Pressable
        style={({ pressed }) => [
          styles.primaryBtn,
          { backgroundColor: colors.primary, opacity: pressed ? 0.85 : 1 },
        ]}
        onPress={handleOpenWeb}
      >
        <ExternalLink size={18} color="#fff" />
        <Text style={styles.primaryBtnText}>Открыть {WEB_URL.replace("https://", "")}</Text>
      </Pressable>

      <Pressable
        style={({ pressed }) => [
          styles.secondaryBtn,
          {
            backgroundColor: colors.destructive + "15",
            borderColor: colors.destructive + "30",
            opacity: pressed ? 0.7 : 1,
          },
        ]}
        onPress={handleLogout}
        disabled={isLoggingOut}
      >
        <LogOut size={16} color={colors.destructive} />
        <Text style={[styles.secondaryBtnText, { color: colors.destructive }]}>
          {isLoggingOut ? "Выход..." : "Выйти"}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: "center", justifyContent: "center", padding: 32, gap: 16 },
  iconWrap: { width: 96, height: 96, borderRadius: 48, alignItems: "center", justifyContent: "center", marginBottom: 8 },
  title: { fontSize: 24, fontWeight: "800" as const, textAlign: "center" as const },
  subtitle: { fontSize: 15, textAlign: "center" as const, lineHeight: 22, marginBottom: 12 },
  primaryBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: 14,
  },
  primaryBtnText: { color: "#fff", fontSize: 15, fontWeight: "700" as const },
  secondaryBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  secondaryBtnText: { fontSize: 14, fontWeight: "700" as const },
});
