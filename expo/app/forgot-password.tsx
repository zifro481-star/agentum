import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  Pressable,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
} from "react-native";
import { useRouter, Stack } from "expo-router";
import { Mail, ArrowLeft, CheckCircle } from "lucide-react-native";
import { useTheme } from "@/hooks/useTheme";
import { authApi } from "@/services/api";

export default function ForgotPasswordScreen() {
  const { colors } = useTheme();
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ sent: boolean; channel: string } | null>(null);

  const handleSubmit = useCallback(async () => {
    setError(null);
    const trimmed = email.trim().toLowerCase();
    if (!trimmed) {
      setError("Введите email");
      return;
    }
    setLoading(true);
    try {
      const res = await authApi.forgotPassword(trimmed);
      setResult(res as unknown as { sent: boolean; channel: string });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Произошла ошибка";
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [email]);

  const channelText = result?.channel === "telegram" ? "в Telegram" : "на почту";

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.background }]}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <Stack.Screen options={{ headerShown: false }} />
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Pressable onPress={() => router.back()} style={styles.backBtn} hitSlop={12}>
          <ArrowLeft size={22} color={colors.foreground} />
        </Pressable>

        <Text style={[styles.title, { color: colors.foreground }]}>Восстановление пароля</Text>

        {result ? (
          <View style={styles.successBlock}>
            <View style={[styles.successIcon, { backgroundColor: "#22c55e15" }]}>
              <CheckCircle size={40} color="#22c55e" />
            </View>
            <Text style={[styles.successTitle, { color: colors.foreground }]}>
              Временный пароль отправлен {channelText}
            </Text>
            <Text style={[styles.successDesc, { color: colors.mutedForeground }]}>
              Используйте его для входа. После входа рекомендуем сменить пароль в настройках профиля.
            </Text>
            <Pressable
              style={({ pressed }) => [
                styles.submitBtn,
                { backgroundColor: colors.primary, opacity: pressed ? 0.8 : 1 },
              ]}
              onPress={() => router.replace("/login")}
            >
              <Text style={styles.submitBtnText}>Войти</Text>
            </Pressable>
          </View>
        ) : (
          <>
            <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
              Введите email вашего аккаунта. Мы отправим временный пароль в Telegram (если привязан) или на почту.
            </Text>

            {error ? (
              <View style={[styles.errorBanner, { backgroundColor: colors.destructive + "15", borderColor: colors.destructive + "30" }]}>
                <Text style={[styles.errorText, { color: colors.destructive }]}>{error}</Text>
              </View>
            ) : null}

            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, { color: colors.foreground }]}>Email</Text>
              <View style={[styles.inputContainer, { backgroundColor: colors.inputBackground, borderColor: colors.inputBorder }]}>
                <Mail size={18} color={colors.mutedForeground} />
                <TextInput
                  style={[styles.input, { color: colors.foreground }]}
                  placeholder="partner@example.com"
                  placeholderTextColor={colors.mutedForeground}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  value={email}
                  onChangeText={setEmail}
                />
              </View>
            </View>

            <Pressable
              style={({ pressed }) => [
                styles.submitBtn,
                { backgroundColor: colors.primary, opacity: pressed || loading ? 0.8 : 1 },
              ]}
              onPress={() => void handleSubmit()}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#fff" size="small" />
              ) : (
                <Text style={styles.submitBtnText}>Отправить временный пароль</Text>
              )}
            </Pressable>
          </>
        )}

        <Pressable onPress={() => router.back()} style={styles.backLink}>
          <Text style={[styles.backLinkText, { color: colors.primary }]}>Вернуться ко входу</Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { flexGrow: 1, padding: 24, paddingTop: 60 },
  backBtn: { marginBottom: 24 },
  title: { fontSize: 24, fontWeight: "800" as const, marginBottom: 8 },
  subtitle: { fontSize: 14, lineHeight: 20, marginBottom: 24, color: "#888" },
  successBlock: { alignItems: "center", paddingTop: 20 },
  successIcon: { width: 80, height: 80, borderRadius: 40, alignItems: "center", justifyContent: "center", marginBottom: 20 },
  successTitle: { fontSize: 18, fontWeight: "700" as const, textAlign: "center", marginBottom: 8 },
  successDesc: { fontSize: 14, textAlign: "center", lineHeight: 20, marginBottom: 24, paddingHorizontal: 16 },
  errorBanner: { borderRadius: 12, padding: 12, borderWidth: 1, marginBottom: 16 },
  errorText: { fontSize: 13, fontWeight: "600" as const, textAlign: "center" },
  inputGroup: { gap: 6, marginBottom: 20 },
  inputLabel: { fontSize: 14, fontWeight: "600" as const, marginLeft: 2 },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    height: 50,
    gap: 10,
  },
  input: { flex: 1, fontSize: 15, height: "100%" as unknown as number },
  submitBtn: { height: 52, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  submitBtnText: { color: "#fff", fontSize: 16, fontWeight: "800" as const },
  backLink: { alignItems: "center", marginTop: 20 },
  backLinkText: { fontSize: 14, fontWeight: "700" as const },
});
