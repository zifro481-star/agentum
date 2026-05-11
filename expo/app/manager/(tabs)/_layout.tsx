import { Tabs } from "expo-router";
import { LayoutDashboard, Users, ClipboardList, MessageCircle, User } from "lucide-react-native";
import React from "react";
import { Platform, StyleSheet } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { useTheme } from "@/hooks/useTheme";
import { notificationsApi, conversationsApi } from "@/services/api";

export default function ManagerTabLayout() {
  const { colors } = useTheme();

  const { data: notifications = [] } = useQuery({
    queryKey: ["notifications"],
    queryFn: notificationsApi.list,
    staleTime: 5000,
    refetchInterval: 30000,
  });

  const { data: conversations = [] } = useQuery({
    queryKey: ["manager-conversations-tabbadge"],
    queryFn: conversationsApi.list,
    staleTime: 15000,
    refetchInterval: 30000,
  });

  const unreadNotifications = notifications.filter(
    (n) => !n.read && n.source === "notification"
  ).length;

  const unreadConvs = conversations.reduce(
    (sum, c) => sum + (typeof c.unreadCount === "number" ? c.unreadCount : 0),
    0
  );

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
          tabBarBadgeStyle: unreadNotifications > 0
            ? { backgroundColor: colors.destructive, fontSize: 9, minWidth: 16, height: 16, lineHeight: 14, paddingHorizontal: 2 }
            : undefined,
        }}
      />
      <Tabs.Screen
        name="agents"
        options={{
          title: "Партнёры",
          tabBarIcon: ({ color, size }) => <Users color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="leads"
        options={{
          title: "Лиды",
          tabBarIcon: ({ color, size }) => <ClipboardList color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="conversations"
        options={{
          title: "Диалоги",
          tabBarIcon: ({ color, size }) => <MessageCircle color={color} size={size} />,
          tabBarBadge: unreadConvs > 0 ? (unreadConvs > 99 ? "99+" : unreadConvs) : undefined,
          tabBarBadgeStyle: unreadConvs > 0
            ? { backgroundColor: colors.primary, fontSize: 10 }
            : undefined,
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
