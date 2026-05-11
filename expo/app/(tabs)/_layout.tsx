import { Tabs } from "expo-router";
import { LayoutDashboard, Users, User, MessageCircle } from "lucide-react-native";
import React from "react";
import { Platform, StyleSheet, View, Text } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { useTheme } from "@/hooks/useTheme";
import { notificationsApi, statsApi } from "@/services/api";

function RubleIcon({ color, size }: { color: string; size: number }) {
  return (
    <View style={[styles.rubleContainer, { width: size, height: size }]}>
      <Text style={[styles.rubleText, { color, fontSize: size * 0.75 }]}>₽</Text>
    </View>
  );
}

export default function TabLayout() {
  const { colors } = useTheme();

  const { data: notifications = [] } = useQuery({
    queryKey: ["notifications"],
    queryFn: notificationsApi.list,
    staleTime: 5000,
    refetchInterval: 30000,
  });

  const { data: stats } = useQuery({
    queryKey: ["stats"],
    queryFn: statsApi.get,
    staleTime: 30000,
  });

  const unreadNotifications = notifications.filter((n: { read?: boolean; source?: string }) => !n.read && n.source === "notification").length;
  const activeLeads = stats?.activeLeads ?? 0;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.mutedForeground,
        tabBarStyle: {
          backgroundColor: colors.card,
          borderTopColor: colors.border,
          borderTopWidth: StyleSheet.hairlineWidth,
          ...(Platform.OS === "web" ? { height: 60 } : {}),
        },
        tabBarLabelStyle: {
          fontSize: 10,
          fontWeight: "600" as const,
        },
      }}
    >
      <Tabs.Screen
        name="(home)"
        options={{
          title: "Главная",
          tabBarIcon: ({ color, size }) => <LayoutDashboard color={color} size={size} />,
          tabBarBadge: unreadNotifications > 0 ? (unreadNotifications > 99 ? "99+" : unreadNotifications) : undefined,
          tabBarBadgeStyle: unreadNotifications > 0 ? { backgroundColor: colors.destructive, fontSize: 9, minWidth: 16, height: 16, lineHeight: 14, paddingHorizontal: 2 } : undefined,
        }}
      />
      <Tabs.Screen
        name="leads"
        options={{
          title: "Лиды",
          tabBarIcon: ({ color, size }) => <Users color={color} size={size} />,
          tabBarBadge: activeLeads > 0 ? activeLeads : undefined,
          tabBarBadgeStyle: activeLeads > 0 ? { backgroundColor: colors.primary, fontSize: 10 } : undefined,
        }}
      />
      <Tabs.Screen
        name="finance"
        options={{
          title: "Финансы",
          tabBarIcon: ({ color, size }) => <RubleIcon color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="service"
        options={{
          title: "Сообщения",
          tabBarIcon: ({ color, size }) => <MessageCircle color={color} size={size} />,
          // @ts-expect-error supported at runtime in expo-router v3 navigator
          unmountOnBlur: true,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: "Профиль",
          tabBarIcon: ({ color, size }) => <User color={color} size={size} />,
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  rubleContainer: {
    alignItems: "center",
    justifyContent: "center",
  },
  rubleText: {
    fontWeight: "700" as const,
  },
});
