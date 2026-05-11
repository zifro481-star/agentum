import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Stack, useRouter, useSegments } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import React, { useEffect } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { useTheme } from "@/hooks/useTheme";
import { usePushNotifications } from "@/hooks/usePushNotifications";
import { setUnauthorizedHandler } from "@/services/api";

void SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient();

const AUTH_ROUTES = new Set(["login", "register", "forgot-password"]);
const SHARED_AUTHENTICATED_ROUTES = new Set(["profile"]);

function RootLayoutNav() {
  const { isAuthenticated, isLoading, user, logout } = useAuth();
  const { colors } = useTheme();
  const router = useRouter();
  const segments = useSegments();

  useEffect(() => {
    setUnauthorizedHandler(() => {
      console.log("[Root] Unauthorized — forcing logout");
      logout();
    });
    return () => setUnauthorizedHandler(null);
  }, [logout]);

  useEffect(() => {
    if (isLoading) return;

    const firstSegment = segments[0] ?? "";
    const inAuthGroup = AUTH_ROUTES.has(firstSegment);
    const role = (user?.role ?? "").toLowerCase();

    if (!isAuthenticated) {
      if (!inAuthGroup) router.replace("/login");
      return;
    }

    if (role === "admin") {
      if (firstSegment !== "admin-screen") {
        router.replace("/admin-screen");
      }
      return;
    }

    if (role === "manager") {
      if (firstSegment !== "manager" && !SHARED_AUTHENTICATED_ROUTES.has(firstSegment)) {
        router.replace("/manager");
      }
      return;
    }

    if (firstSegment === "manager" || firstSegment === "admin-screen" || inAuthGroup) {
      router.replace("/");
    }
  }, [isAuthenticated, isLoading, segments, user, router]);

  usePushNotifications(isAuthenticated);

  useEffect(() => {
    if (!isLoading) {
      void SplashScreen.hideAsync();
    }
  }, [isLoading]);

  return (
    <Stack
      screenOptions={{
        headerBackTitle: "Назад",
        headerStyle: { backgroundColor: colors.background },
        headerTintColor: colors.foreground,
        headerShadowVisible: false,
      }}
    >
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="manager" options={{ headerShown: false }} />
      <Stack.Screen name="profile" options={{ headerShown: false }} />
      <Stack.Screen name="admin-screen" options={{ headerShown: false }} />
      <Stack.Screen name="login" options={{ headerShown: false }} />
      <Stack.Screen name="register" options={{ headerShown: true, title: "Регистрация" }} />
      <Stack.Screen name="forgot-password" options={{ headerShown: false }} />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <QueryClientProvider client={queryClient}>
      <GestureHandlerRootView>
        <AuthProvider>
          <RootLayoutNav />
        </AuthProvider>
      </GestureHandlerRootView>
    </QueryClientProvider>
  );
}
