import React, { useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import { Stack, useRouter } from "expo-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Bell,
  Info,
  AlertTriangle,
  CheckCircle2,
  Gift,
  Megaphone,
  Radio,
  CheckCheck,
} from "lucide-react-native";
import { useTheme } from "@/hooks/useTheme";
import { notificationsApi } from "@/services/api";
import type { AppNotification } from "@/types";

const TYPE_CONFIG: Record<
  string,
  { icon: typeof Info; color: string }
> = {
  info: { icon: Info, color: "#3b82f6" },
  success: { icon: CheckCircle2, color: "#22c55e" },
  warning: { icon: AlertTriangle, color: "#f59e0b" },
  error: { icon: AlertTriangle, color: "#ef4444" },
  news: { icon: Megaphone, color: "#8b5cf6" },
  giveaway: { icon: Gift, color: "#ec4899" },
  broadcast: { icon: Radio, color: "#06b6d4" },
};

function formatDate(dateStr: string): string {
  try {
    const d = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - d.getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    if (diffDays === 0) {
      return d.toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" });
    }
    if (diffDays === 1) return "Вчера";
    if (diffDays < 7) return `${diffDays} дн. назад`;
    return d.toLocaleDateString("ru-RU", { day: "numeric", month: "short" });
  } catch {
    return dateStr;
  }
}

export default function NotificationsScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const queryClient = useQueryClient();

  const { data: notifications = [], isLoading, refetch, isRefetching } = useQuery({
    queryKey: ["notifications"],
    queryFn: notificationsApi.list,
    refetchInterval: 60000,
  });

  const markAllMutation = useMutation({
    mutationFn: () => notificationsApi.markAllRead(),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["notifications"] });
    },
  });

  const unreadCount = notifications.filter((n) => !n.read).length;

  const renderItem = useCallback(
    ({ item }: { item: AppNotification }) => {
      const config = TYPE_CONFIG[item.type] ?? TYPE_CONFIG.info;
      const Icon = config.icon;

      return (
        <Pressable
          style={[
            styles.card,
            {
              backgroundColor: item.read ? colors.card : colors.primary + "08",
              borderColor: item.read ? colors.border : colors.primary + "20",
            },
          ]}
          onPress={() => {
            if (!item.read && item.source === "notification") {
              notificationsApi.markRead(item.id).then(() => {
                void queryClient.invalidateQueries({ queryKey: ["notifications"] });
              }).catch(() => {});
            }
            if (item.source === "announcement") {
              router.push({
                pathname: "/service/announcements",
                params: { openId: item.id },
              } as never);
            }
          }}
        >
          <View style={[styles.iconWrap, { backgroundColor: config.color + "15" }]}>
            <Icon size={18} color={config.color} />
          </View>
          <View style={styles.cardInfo}>
            <Text
              style={[
                styles.cardTitle,
                { color: colors.foreground, fontWeight: item.read ? ("500" as const) : ("700" as const) },
              ]}
              numberOfLines={1}
            >
              {item.title}
            </Text>
            <Text
              style={[styles.cardMsg, { color: colors.mutedForeground }]}
              numberOfLines={2}
            >
              {item.message}
            </Text>
            <Text style={[styles.cardDate, { color: colors.mutedForeground }]}>
              {formatDate(item.createdAt)}
            </Text>
          </View>
          {!item.read && (
            <View style={[styles.unreadDot, { backgroundColor: colors.primary }]} />
          )}
        </Pressable>
      );
    },
    [colors, router]
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Stack.Screen
        options={{
          title: "Уведомления",
          headerRight: () =>
            unreadCount > 0 ? (
              <Pressable
                onPress={() => markAllMutation.mutate()}
                hitSlop={8}
                style={{ marginRight: 4 }}
                disabled={markAllMutation.isPending}
              >
                <CheckCheck size={20} color={colors.primary} />
              </Pressable>
            ) : null,
        }}
      />
      {isLoading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <FlatList
          data={notifications}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={() => void refetch()}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <View style={[styles.emptyIcon, { backgroundColor: "#3b82f615" }]}>
                <Bell size={32} color="#3b82f6" />
              </View>
              <Text style={[styles.emptyTitle, { color: colors.foreground }]}>
                Нет уведомлений
              </Text>
              <Text style={[styles.emptyDesc, { color: colors.mutedForeground }]}>
                Здесь будут появляться уведомления о новых событиях
              </Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  centered: { flex: 1, alignItems: "center", justifyContent: "center" },
  listContent: { padding: 16, gap: 8 },
  card: {
    flexDirection: "row",
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    gap: 12,
    alignItems: "flex-start",
  },
  iconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  cardInfo: { flex: 1 },
  cardTitle: { fontSize: 14, marginBottom: 3 },
  cardMsg: { fontSize: 13, lineHeight: 18, marginBottom: 4 },
  cardDate: { fontSize: 11 },
  unreadDot: { width: 8, height: 8, borderRadius: 4, marginTop: 4 },
  emptyState: { alignItems: "center", paddingTop: 80, paddingHorizontal: 40 },
  emptyIcon: {
    width: 64,
    height: 64,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  emptyTitle: { fontSize: 18, fontWeight: "700" as const, marginBottom: 8 },
  emptyDesc: { fontSize: 14, textAlign: "center" as const, lineHeight: 20 },
});
