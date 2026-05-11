import { Stack, useRouter } from "expo-router";
import React from "react";
import { Pressable, View, Text, StyleSheet } from "react-native";
import { Bell } from "lucide-react-native";
import { useQuery } from "@tanstack/react-query";
import { useTheme } from "@/hooks/useTheme";
import { notificationsApi } from "@/services/api";

export default function HomeLayout() {
  const { colors } = useTheme();
  const router = useRouter();

  const { data: notifications = [] } = useQuery({
    queryKey: ["notifications"],
    queryFn: notificationsApi.list,
    staleTime: 5000,
    refetchInterval: 30000,
  });

  const unreadCount = notifications.filter((n: { read?: boolean; source?: string }) => !n.read && n.source === "notification").length;

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.background },
        headerTintColor: colors.foreground,
        headerTitleStyle: { fontWeight: "700" as const },
        headerShadowVisible: false,
      }}
    >
      <Stack.Screen
        name="index"
        options={{
          title: "Агентум Про",
          headerRight: () => (
            <Pressable
              onPress={() => router.push("/(tabs)/(home)/notifications" as never)}
              hitSlop={8}
              style={styles.bellBtn}
            >
              <Bell size={22} color={colors.foreground} />
              {unreadCount > 0 && (
                <View style={[styles.badge, { backgroundColor: colors.destructive }]}>
                  <Text style={styles.badgeText}>
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </Text>
                </View>
              )}
            </Pressable>
          ),
        }}
      />
      <Stack.Screen name="notifications" options={{ title: "Уведомления" }} />
    </Stack>
  );
}

const styles = StyleSheet.create({
  bellBtn: { flexDirection: "row" as const, alignItems: "center" as const, marginRight: 8 },
  badge: {
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    alignItems: "center" as const,
    justifyContent: "center" as const,
    paddingHorizontal: 4,
    marginLeft: 4,
  },
  badgeText: { color: "#fff", fontSize: 10, fontWeight: "800" as const },
});
