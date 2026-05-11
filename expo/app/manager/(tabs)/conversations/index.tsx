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
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { MessageCircle, AlertTriangle, Sparkles } from "lucide-react-native";
import { useTheme } from "@/hooks/useTheme";
import { conversationsApi } from "@/services/api";
import type { ConversationDetail } from "@/types";

const STATUS_LABELS: Record<string, string> = {
  waiting: "Ожидает",
  active: "Активный",
  resolved: "Завершён",
  escalated: "Эскалация",
};

const STATUS_COLORS: Record<string, string> = {
  waiting: "#f59e0b",
  active: "#22c55e",
  resolved: "#71717a",
  escalated: "#ef4444",
};

const MODE_LABELS: Record<string, string> = {
  manual: "Ручной",
  "semi-auto": "Полуавто",
  auto: "Авто",
};

function formatTime(dateStr: string | null): string {
  if (!dateStr) return "";
  try {
    const d = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - d.getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    if (diffDays === 0) return d.toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" });
    if (diffDays === 1) return "Вчера";
    if (diffDays < 7) return `${diffDays} дн.`;
    return d.toLocaleDateString("ru-RU", { day: "numeric", month: "short" });
  } catch {
    return dateStr;
  }
}

function getInitial(name: string | null): string {
  if (!name) return "?";
  return name.trim().charAt(0).toUpperCase() || "?";
}

export default function ManagerConversationsScreen() {
  const { colors } = useTheme();
  const router = useRouter();

  const { data: conversations = [], isLoading, refetch, isRefetching } = useQuery({
    queryKey: ["manager-conversations"],
    queryFn: conversationsApi.listDetailed,
    refetchInterval: 15000,
    refetchIntervalInBackground: true,
  });

  const renderConv = useCallback(
    ({ item }: { item: ConversationDetail }) => {
      const statusColor = STATUS_COLORS[item.status] ?? colors.mutedForeground;
      const displayName = item.clientName ?? item.agentName ?? "Без названия";
      return (
        <Pressable
          style={({ pressed }) => [
            styles.card,
            { backgroundColor: colors.card, borderColor: colors.border, opacity: pressed ? 0.7 : 1 },
          ]}
          onPress={() => router.push(`/manager/conversations/${item.id}` as never)}
        >
          <View style={[styles.avatar, { backgroundColor: colors.primary + "20" }]}>
            <Text style={[styles.avatarText, { color: colors.primary }]}>{getInitial(displayName)}</Text>
          </View>
          <View style={styles.main}>
            <View style={styles.nameRow}>
              <Text style={[styles.name, { color: colors.foreground }]} numberOfLines={1}>
                {displayName}
              </Text>
              {item.lastMessageAt && (
                <Text style={[styles.time, { color: colors.mutedForeground }]}>
                  {formatTime(item.lastMessageAt)}
                </Text>
              )}
            </View>
            <View style={styles.msgRow}>
              <Text style={[styles.lastMsg, { color: colors.mutedForeground }]} numberOfLines={1}>
                {item.lastMessage ?? "Нет сообщений"}
              </Text>
              {item.unreadCount > 0 && (
                <View style={[styles.unreadBadge, { backgroundColor: colors.primary }]}>
                  <Text style={styles.unreadText}>{item.unreadCount > 99 ? "99+" : item.unreadCount}</Text>
                </View>
              )}
            </View>
            <View style={styles.metaRow}>
              <View style={[styles.statusChip, { backgroundColor: statusColor + "20" }]}>
                <Text style={[styles.statusText, { color: statusColor }]}>
                  {STATUS_LABELS[item.status] ?? item.status}
                </Text>
              </View>
              {item.mode && item.mode !== "manual" && (
                <View style={[styles.modeChip, { backgroundColor: "#8b5cf620" }]}>
                  <Sparkles size={9} color="#8b5cf6" />
                  <Text style={[styles.modeText, { color: "#8b5cf6" }]}>
                    {MODE_LABELS[item.mode] ?? item.mode}
                  </Text>
                </View>
              )}
              {item.hasAttention && (
                <View style={[styles.attentionChip, { backgroundColor: colors.warning + "20" }]}>
                  <AlertTriangle size={9} color={colors.warning} />
                  <Text style={[styles.attentionText, { color: colors.warning }]}>Внимание</Text>
                </View>
              )}
            </View>
          </View>
        </Pressable>
      );
    },
    [colors, router]
  );

  if (isLoading) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <FlatList
        data={conversations}
        keyExtractor={(item) => item.id}
        renderItem={renderConv}
        contentContainerStyle={styles.listContent}
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => void refetch()} />}
        ListEmptyComponent={
          <View style={styles.empty}>
            <MessageCircle size={48} color={colors.mutedForeground} />
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>Диалогов нет</Text>
            <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
              Новые обращения партнёров появятся здесь.
            </Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  centered: { flex: 1, alignItems: "center", justifyContent: "center" },
  listContent: { padding: 16, gap: 10 },
  card: { flexDirection: "row", gap: 12, borderRadius: 14, padding: 14, borderWidth: 1 },
  avatar: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
  avatarText: { fontSize: 18, fontWeight: "800" as const },
  main: { flex: 1, gap: 4 },
  nameRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  name: { fontSize: 14, fontWeight: "700" as const, flex: 1, marginRight: 8 },
  time: { fontSize: 11 },
  msgRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  lastMsg: { fontSize: 13, flex: 1 },
  unreadBadge: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    paddingHorizontal: 6,
    alignItems: "center",
    justifyContent: "center",
  },
  unreadText: { color: "#fff", fontSize: 11, fontWeight: "700" as const },
  metaRow: { flexDirection: "row", gap: 6, marginTop: 4 },
  statusChip: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8 },
  statusText: { fontSize: 10, fontWeight: "700" as const },
  modeChip: { flexDirection: "row", alignItems: "center", gap: 3, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8 },
  modeText: { fontSize: 10, fontWeight: "700" as const },
  attentionChip: { flexDirection: "row", alignItems: "center", gap: 3, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8 },
  attentionText: { fontSize: 10, fontWeight: "700" as const },
  empty: { alignItems: "center", paddingTop: 80, paddingHorizontal: 32, gap: 12 },
  emptyTitle: { fontSize: 18, fontWeight: "700" as const },
  emptyText: { fontSize: 14, textAlign: "center" as const, lineHeight: 20 },
});
