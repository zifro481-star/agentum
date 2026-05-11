import React, { useState, useCallback } from "react";
import {
  View, Text, StyleSheet, TextInput, Pressable, ScrollView, ActivityIndicator, Alert,
} from "react-native";
import { Stack } from "expo-router";
import { Lock, Eye, EyeOff, CheckCircle } from "lucide-react-native";
import { useTheme } from "@/hooks/useTheme";
import { requestRaw } from "@/services/api";

export default function ChangePasswordScreen() {
  const { colors } = useTheme();
  const [current, setCurrent] = useState("");
  const [newPass, setNewPass] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleSubmit = useCallback(async () => {
    setError(null);
    if (!current) { setError("Введите текущий пароль"); return; }
    if (newPass.length < 6) { setError("Новый пароль минимум 6 символов"); return; }
    if (newPass !== confirm) { setError("Пароли не совпадают"); return; }

    setLoading(true);
    try {
      const res = await requestRaw("/auth/change-password", {
        method: "POST",
        body: JSON.stringify({ currentPassword: current, newPassword: newPass }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error((data as { error?: string }).error || "Ошибка смены пароля");
      }
      setSuccess(true);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Ошибка");
    } finally {
      setLoading(false);
    }
  }, [current, newPass, confirm]);

  if (success) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <Stack.Screen options={{ title: "Смена пароля" }} />
        <View style={styles.centered}>
          <View style={[styles.successIcon, { backgroundColor: "#22c55e15" }]}>
            <CheckCircle size={40} color="#22c55e" />
          </View>
          <Text style={[styles.successTitle, { color: colors.foreground }]}>Пароль изменён</Text>
          <Text style={[styles.successDesc, { color: colors.mutedForeground }]}>
            Используйте новый пароль при следующем входе
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Stack.Screen options={{ title: "Смена пароля" }} />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {error ? (
          <View style={[styles.errorBanner, { backgroundColor: colors.destructive + "15", borderColor: colors.destructive + "30" }]}>
            <Text style={[styles.errorText, { color: colors.destructive }]}>{error}</Text>
          </View>
        ) : null}

        <View style={styles.inputGroup}>
          <Text style={[styles.label, { color: colors.foreground }]}>Текущий пароль</Text>
          <View style={[styles.inputRow, { backgroundColor: colors.inputBackground, borderColor: colors.inputBorder }]}>
            <Lock size={18} color={colors.mutedForeground} />
            <TextInput
              style={[styles.input, { color: colors.foreground }]}
              secureTextEntry={!show}
              value={current}
              onChangeText={setCurrent}
              placeholder="Текущий пароль"
              placeholderTextColor={colors.mutedForeground}
            />
          </View>
        </View>

        <View style={styles.inputGroup}>
          <Text style={[styles.label, { color: colors.foreground }]}>Новый пароль</Text>
          <View style={[styles.inputRow, { backgroundColor: colors.inputBackground, borderColor: colors.inputBorder }]}>
            <Lock size={18} color={colors.mutedForeground} />
            <TextInput
              style={[styles.input, { color: colors.foreground }]}
              secureTextEntry={!show}
              value={newPass}
              onChangeText={setNewPass}
              placeholder="Минимум 6 символов"
              placeholderTextColor={colors.mutedForeground}
            />
            <Pressable onPress={() => setShow(!show)} hitSlop={8}>
              {show ? <EyeOff size={18} color={colors.mutedForeground} /> : <Eye size={18} color={colors.mutedForeground} />}
            </Pressable>
          </View>
        </View>

        <View style={styles.inputGroup}>
          <Text style={[styles.label, { color: colors.foreground }]}>Подтвердите пароль</Text>
          <View style={[styles.inputRow, { backgroundColor: colors.inputBackground, borderColor: colors.inputBorder }]}>
            <Lock size={18} color={colors.mutedForeground} />
            <TextInput
              style={[styles.input, { color: colors.foreground }]}
              secureTextEntry={!show}
              value={confirm}
              onChangeText={setConfirm}
              placeholder="Повторите пароль"
              placeholderTextColor={colors.mutedForeground}
            />
          </View>
        </View>

        <Pressable
          style={({ pressed }) => [styles.btn, { backgroundColor: colors.primary, opacity: pressed || loading ? 0.8 : 1 }]}
          onPress={() => void handleSubmit()}
          disabled={loading}
        >
          {loading ? <ActivityIndicator color="#fff" size="small" /> : <Text style={styles.btnText}>Сменить пароль</Text>}
        </Pressable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  centered: { flex: 1, alignItems: "center", justifyContent: "center", padding: 40 },
  successIcon: { width: 80, height: 80, borderRadius: 40, alignItems: "center", justifyContent: "center", marginBottom: 20 },
  successTitle: { fontSize: 20, fontWeight: "800" as const, marginBottom: 8 },
  successDesc: { fontSize: 14, textAlign: "center", lineHeight: 20 },
  content: { padding: 24, gap: 16 },
  errorBanner: { borderRadius: 12, padding: 12, borderWidth: 1 },
  errorText: { fontSize: 13, fontWeight: "600" as const, textAlign: "center" },
  inputGroup: { gap: 6 },
  label: { fontSize: 14, fontWeight: "600" as const, marginLeft: 2 },
  inputRow: { flexDirection: "row", alignItems: "center", borderRadius: 12, borderWidth: 1, paddingHorizontal: 14, height: 50, gap: 10 },
  input: { flex: 1, fontSize: 15, height: "100%" as unknown as number },
  btn: { height: 52, borderRadius: 14, alignItems: "center", justifyContent: "center", marginTop: 8 },
  btnText: { color: "#fff", fontSize: 16, fontWeight: "800" as const },
});
