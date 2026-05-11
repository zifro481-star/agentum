import React, { useState, useRef, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  Pressable,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Animated,
  ActivityIndicator,
} from "react-native";
import { useRouter, Stack } from "expo-router";
import { Shield, Mail, Lock, Eye, EyeOff, Smartphone } from "lucide-react-native";
import { useTheme } from "@/hooks/useTheme";
import { useAuth } from "@/contexts/AuthContext";

export default function LoginScreen() {
  const { colors } = useTheme();
  const { login, isLoggingIn, loginError } = useAuth();
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const logoScale = useRef(new Animated.Value(0.8)).current;
  const logoOpacity = useRef(new Animated.Value(0)).current;

  React.useEffect(() => {
    Animated.parallel([
      Animated.spring(logoScale, {
        toValue: 1,
        friction: 8,
        tension: 40,
        useNativeDriver: true,
      }),
      Animated.timing(logoOpacity, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }),
    ]).start();
  }, [logoScale, logoOpacity]);

  const handleLogin = useCallback(async () => {
    setLocalError(null);
    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail) {
      setLocalError("Введите email");
      return;
    }
    if (!password) {
      setLocalError("Введите пароль");
      return;
    }
    try {
      console.log("[Login] Submitting login for:", trimmedEmail);
      await login({ email: trimmedEmail, password });
      console.log("[Login] Login succeeded");
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Ошибка входа";
      console.log("[Login] Login error:", message);
      const isNetworkError = message.includes("Network") || message.includes("fetch") || message.includes("Failed") || message.includes("CORS") || message.includes("blocked");
      if (isNetworkError && Platform.OS === "web") {
        setLocalError("Веб-превью не поддерживает подключение к серверу (CORS). Откройте приложение на телефоне через QR-код.");
      } else if (isNetworkError) {
        setLocalError("Нет подключения к серверу. Проверьте интернет.");
      } else {
        setLocalError(message);
      }
    }
  }, [email, password, login]);

  const error = localError || loginError;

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
        <Animated.View
          style={[
            styles.logoContainer,
            { opacity: logoOpacity, transform: [{ scale: logoScale }] },
          ]}
        >
          <View style={[styles.logoCircle, { backgroundColor: colors.primary + "15" }]}>
            <Shield size={40} color={colors.primary} />
          </View>
          <Text style={[styles.appName, { color: colors.foreground }]}>
            Агентум Про
          </Text>
          <Text style={[styles.appTagline, { color: colors.mutedForeground }]}>
            Партнёрская сеть по банкротству
          </Text>
        </Animated.View>

        {Platform.OS === "web" ? (
          <View style={[styles.webBanner, { backgroundColor: colors.primary + "12", borderColor: colors.primary + "30" }]}>
            <View style={styles.webBannerHeader}>
              <Smartphone size={16} color={colors.primary} />
              <Text style={[styles.webBannerTitle, { color: colors.primary }]}>Для входа используйте телефон</Text>
            </View>
            <Text style={[styles.webBannerText, { color: colors.mutedForeground }]}>
              Веб-превью предназначено для просмотра дизайна.{"\n"}Для полноценной работы отсканируйте QR-код в Expo Go.
            </Text>
          </View>
        ) : null}

        <View style={styles.form}>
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
                testID="login-email"
              />
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Text style={[styles.inputLabel, { color: colors.foreground }]}>Пароль</Text>
            <View style={[styles.inputContainer, { backgroundColor: colors.inputBackground, borderColor: colors.inputBorder }]}>
              <Lock size={18} color={colors.mutedForeground} />
              <TextInput
                style={[styles.input, { color: colors.foreground }]}
                placeholder="Введите пароль"
                placeholderTextColor={colors.mutedForeground}
                secureTextEntry={!showPassword}
                value={password}
                onChangeText={setPassword}
                testID="login-password"
              />
              <Pressable onPress={() => setShowPassword(!showPassword)} hitSlop={8}>
                {showPassword ? (
                  <EyeOff size={18} color={colors.mutedForeground} />
                ) : (
                  <Eye size={18} color={colors.mutedForeground} />
                )}
              </Pressable>
            </View>
          </View>

          <Pressable
            style={({ pressed }) => [
              styles.loginButton,
              {
                backgroundColor: colors.primary,
                opacity: pressed || isLoggingIn ? 0.8 : 1,
              },
            ]}
            onPress={() => void handleLogin()}
            disabled={isLoggingIn}
            testID="login-submit"
          >
            {isLoggingIn ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <Text style={styles.loginButtonText}>Войти</Text>
            )}
          </Pressable>

          <Pressable onPress={() => router.push("/forgot-password" as never)} style={styles.forgotRow}>
            <Text style={[styles.forgotLink, { color: colors.primary }]}>Забыли пароль?</Text>
          </Pressable>

          <View style={styles.registerRow}>
            <Text style={[styles.registerHint, { color: colors.mutedForeground }]}>
              Нет аккаунта?
            </Text>
            <Pressable onPress={() => router.push("/register")}>
              <Text style={[styles.registerLink, { color: colors.primary }]}>
                Зарегистрироваться
              </Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: "center",
    padding: 24,
    paddingBottom: 40,
  },
  logoContainer: {
    alignItems: "center",
    marginBottom: 40,
  },
  logoCircle: {
    width: 80,
    height: 80,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  appName: {
    fontSize: 28,
    fontWeight: "900" as const,
    letterSpacing: -0.5,
  },
  appTagline: {
    fontSize: 14,
    marginTop: 4,
  },
  form: {
    gap: 16,
  },
  errorBanner: {
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
  },
  errorText: {
    fontSize: 13,
    fontWeight: "600" as const,
    textAlign: "center",
  },
  inputGroup: {
    gap: 6,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: "600" as const,
    marginLeft: 2,
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    height: 50,
    gap: 10,
  },
  input: {
    flex: 1,
    fontSize: 15,
    height: "100%" as unknown as number,
  },
  loginButton: {
    height: 52,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 8,
  },
  loginButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "800" as const,
  },
  registerRow: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 6,
    marginTop: 8,
  },
  registerHint: {
    fontSize: 14,
  },
  registerLink: {
    fontSize: 14,
    fontWeight: "700" as const,
  },
  forgotRow: {
    alignItems: "center",
    marginTop: 4,
  },
  forgotLink: {
    fontSize: 14,
    fontWeight: "600" as const,
  },
  webBanner: {
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    marginBottom: 16,
    gap: 8,
  },
  webBannerHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  webBannerTitle: {
    fontSize: 14,
    fontWeight: "700" as const,
  },
  webBannerText: {
    fontSize: 12,
    lineHeight: 18,
  },
});
