import React, { useCallback, useState } from "react";
import {
  View, Text, StyleSheet, FlatList, Pressable, ActivityIndicator,
  RefreshControl, TextInput, Alert,
} from "react-native";
import { Stack, useLocalSearchParams } from "expo-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Megaphone, Gift, Bell, ChevronDown, ChevronUp, Send, MessageCircle, Shield, User,
} from "lucide-react-native";
import { useTheme } from "@/hooks/useTheme";
import { announcementsApi } from "@/services/api";
import type { Announcement, AnnouncementComment } from "@/types";

const TYPE_CONFIG: Record<string, { icon: typeof Megaphone; color: string; label: string }> = {
  news: { icon: Megaphone, color: "#8b5cf6", label: "Новость" },
  giveaway: { icon: Gift, color: "#ec4899", label: "Розыгрыш" },
  update: { icon: Bell, color: "#3b82f6", label: "Обновление" },
};

const EMOJIS = ["👍", "❤️", "🔥", "👏", "😊", "💪"];

function formatDate(dateStr: string): string {
  try {
    return new Date(dateStr).toLocaleDateString("ru-RU", { day: "numeric", month: "long", year: "numeric" });
  } catch { return dateStr; }
}

function formatTime(dateStr: string): string {
  try {
    const d = new Date(dateStr);
    const now = new Date();
    const diff = now.getTime() - d.getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return "только что";
    if (mins < 60) return `${mins} мин. назад`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours} ч. назад`;
    return d.toLocaleDateString("ru-RU", { day: "numeric", month: "short" });
  } catch { return dateStr; }
}

function ReactionsBar({ id, colors }: { id: string; colors: Record<string, string> }) {
  const queryClient = useQueryClient();
  const { data } = useQuery({
    queryKey: ["reactions", id],
    queryFn: () => announcementsApi.reactions(id),
  });

  const toggleMutation = useMutation({
    mutationFn: (emoji: string) => announcementsApi.toggleReaction(id, emoji),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["reactions", id] });
    },
  });

  const counts = data?.counts ?? [];
  const my = new Set(data?.myReactions ?? []);

  return (
    <View style={styles.reactionsRow}>
      {EMOJIS.map((emoji) => {
        const c = counts.find((x) => x.emoji === emoji);
        const count = c?.count ?? 0;
        const active = my.has(emoji);
        return (
          <Pressable
            key={emoji}
            style={[styles.reactionBtn, active && { backgroundColor: colors.primary + "20", borderColor: colors.primary + "40" }]}
            onPress={() => toggleMutation.mutate(emoji)}
          >
            <Text style={styles.reactionEmoji}>{emoji}</Text>
            {count > 0 && <Text style={[styles.reactionCount, { color: active ? colors.primary : colors.mutedForeground }]}>{count}</Text>}
          </Pressable>
        );
      })}
    </View>
  );
}

function CommentsSection({ id, colors }: { id: string; colors: Record<string, string> }) {
  const queryClient = useQueryClient();
  const [input, setInput] = useState("");

  const { data: comments = [], isLoading } = useQuery({
    queryKey: ["comments", id],
    queryFn: () => announcementsApi.comments(id),
  });

  const sendMutation = useMutation({
    mutationFn: (text: string) => announcementsApi.addComment(id, text),
    onSuccess: () => {
      setInput("");
      void queryClient.invalidateQueries({ queryKey: ["comments", id] });
      void queryClient.invalidateQueries({ queryKey: ["announcements"] });
    },
  });

  const handleSend = useCallback(() => {
    const text = input.trim();
    if (!text || sendMutation.isPending) return;
    sendMutation.mutate(text);
  }, [input, sendMutation]);

  const roleBadge = (role: string) => {
    if (role === "admin") return { label: "Админ", color: "#ef4444" };
    if (role === "manager") return { label: "Менеджер", color: "#06b6d4" };
    return null;
  };

  return (
    <View style={[styles.commentsSection, { borderTopColor: colors.border }]}>
      {isLoading ? (
        <ActivityIndicator size="small" color={colors.primary} style={{ padding: 12 }} />
      ) : (
        comments.map((c: AnnouncementComment) => {
          const badge = roleBadge(c.userRole);
          const initial = (c.userName ?? "?").charAt(0).toUpperCase();
          return (
            <View key={c.id} style={styles.commentRow}>
              <View style={[styles.commentAvatar, { backgroundColor: colors.primary + "15" }]}>
                <Text style={[styles.commentInitial, { color: colors.primary }]}>{initial}</Text>
              </View>
              <View style={styles.commentBody}>
                <View style={styles.commentNameRow}>
                  <Text style={[styles.commentName, { color: colors.foreground }]}>{c.userName}</Text>
                  {badge && (
                    <View style={[styles.roleBadge, { backgroundColor: badge.color + "15" }]}>
                      <Text style={[styles.roleBadgeText, { color: badge.color }]}>{badge.label}</Text>
                    </View>
                  )}
                  <Text style={[styles.commentTime, { color: colors.mutedForeground }]}>{formatTime(c.createdAt)}</Text>
                </View>
                <Text style={[styles.commentText, { color: colors.foreground }]}>{c.text}</Text>
              </View>
            </View>
          );
        })
      )}

      <View style={[styles.commentInputRow, { borderTopColor: colors.border }]}>
        <TextInput
          style={[styles.commentInput, { backgroundColor: colors.inputBackground, borderColor: colors.inputBorder, color: colors.foreground }]}
          placeholder="Написать комментарий..."
          placeholderTextColor={colors.mutedForeground}
          value={input}
          onChangeText={setInput}
          onSubmitEditing={handleSend}
          returnKeyType="send"
        />
        <Pressable
          style={[styles.commentSendBtn, { backgroundColor: input.trim() ? colors.primary : colors.muted }]}
          onPress={handleSend}
          disabled={!input.trim() || sendMutation.isPending}
        >
          <Send size={16} color={input.trim() ? "#fff" : colors.mutedForeground} />
        </Pressable>
      </View>
    </View>
  );
}

export default function AnnouncementsScreen() {
  const { colors } = useTheme();
  const { openId } = useLocalSearchParams<{ openId?: string }>();
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set(openId ? [openId] : []));
  const [commentsOpenIds, setCommentsOpenIds] = useState<Set<string>>(new Set());

  const { data: announcements = [], isLoading, refetch, isRefetching } = useQuery({
    queryKey: ["announcements"],
    queryFn: announcementsApi.list,
  });

  const toggleExpand = useCallback((id: string) => {
    setExpandedIds((prev) => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n; });
  }, []);

  const toggleComments = useCallback((id: string) => {
    setCommentsOpenIds((prev) => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n; });
  }, []);

  const renderItem = useCallback(
    ({ item }: { item: Announcement }) => {
      const config = TYPE_CONFIG[item.type] ?? TYPE_CONFIG.news;
      const Icon = config.icon;
      const isExpanded = expandedIds.has(item.id);
      const isLong = item.content.length > 150;
      const commentsOpen = commentsOpenIds.has(item.id);

      return (
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Pressable onPress={() => isLong && toggleExpand(item.id)}>
            <View style={styles.cardHeader}>
              <View style={[styles.iconWrap, { backgroundColor: config.color + "15" }]}>
                <Icon size={20} color={config.color} />
              </View>
              <View style={styles.cardHeaderInfo}>
                <View style={styles.cardTitleRow}>
                  <Text style={[styles.cardTitle, { color: colors.foreground }]} numberOfLines={2}>{item.title}</Text>
                  <View style={[styles.typeBadge, { backgroundColor: config.color + "15" }]}>
                    <Text style={[styles.typeText, { color: config.color }]}>{config.label}</Text>
                  </View>
                </View>
                <View style={styles.metaRow}>
                  {item.authorName && <Text style={[styles.authorText, { color: colors.mutedForeground }]}>{item.authorName}</Text>}
                  <Text style={[styles.cardDate, { color: colors.mutedForeground }]}>{formatDate(item.createdAt)}</Text>
                </View>
              </View>
            </View>
            <Text style={[styles.cardContent, { color: colors.foreground }]} numberOfLines={isExpanded ? undefined : 4}>
              {item.content}
            </Text>
            {isLong && (
              <View style={styles.expandRow}>
                {isExpanded ? <ChevronUp size={16} color={colors.mutedForeground} /> : <ChevronDown size={16} color={colors.mutedForeground} />}
                <Text style={[styles.expandText, { color: colors.mutedForeground }]}>{isExpanded ? "Свернуть" : "Читать полностью"}</Text>
              </View>
            )}
          </Pressable>

          <ReactionsBar id={item.id} colors={colors} />

          <Pressable onPress={() => toggleComments(item.id)} style={[styles.commentsToggle, { borderTopColor: colors.border }]}>
            <MessageCircle size={16} color={colors.mutedForeground} />
            <Text style={[styles.commentsToggleText, { color: colors.mutedForeground }]}>
              Комментарии{item.commentCount > 0 ? ` (${item.commentCount})` : ""}
            </Text>
            {commentsOpen ? <ChevronUp size={14} color={colors.mutedForeground} /> : <ChevronDown size={14} color={colors.mutedForeground} />}
          </Pressable>

          {commentsOpen && <CommentsSection id={item.id} colors={colors} />}
        </View>
      );
    },
    [colors, expandedIds, commentsOpenIds, toggleExpand, toggleComments]
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Stack.Screen options={{ title: "Объявления" }} />
      {isLoading ? (
        <View style={styles.centered}><ActivityIndicator size="large" color={colors.primary} /></View>
      ) : (
        <FlatList
          data={announcements}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => void refetch()} />}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <View style={[styles.emptyIcon, { backgroundColor: "#f9731615" }]}>
                <Megaphone size={32} color="#f97316" />
              </View>
              <Text style={[styles.emptyTitle, { color: colors.foreground }]}>Нет объявлений</Text>
              <Text style={[styles.emptyDesc, { color: colors.mutedForeground }]}>
                Здесь появятся новости и обновления платформы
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
  listContent: { padding: 16, gap: 12 },
  card: { borderRadius: 14, borderWidth: 1, overflow: "hidden" },
  cardHeader: { flexDirection: "row", gap: 12, padding: 16, paddingBottom: 8 },
  iconWrap: { width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  cardHeaderInfo: { flex: 1 },
  cardTitleRow: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: 8 },
  cardTitle: { fontSize: 15, fontWeight: "700" as const, flex: 1 },
  typeBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  typeText: { fontSize: 10, fontWeight: "700" as const },
  metaRow: { flexDirection: "row", gap: 8, marginTop: 4 },
  authorText: { fontSize: 12, fontWeight: "600" as const },
  cardDate: { fontSize: 12 },
  cardContent: { fontSize: 14, lineHeight: 20, paddingHorizontal: 16 },
  expandRow: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 16, paddingTop: 8 },
  expandText: { fontSize: 13, fontWeight: "600" as const },
  reactionsRow: { flexDirection: "row", gap: 6, paddingHorizontal: 16, paddingVertical: 10 },
  reactionBtn: { flexDirection: "row", alignItems: "center", gap: 3, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 16, borderWidth: 1, borderColor: "transparent" },
  reactionEmoji: { fontSize: 16 },
  reactionCount: { fontSize: 12, fontWeight: "600" as const },
  commentsToggle: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 16, paddingVertical: 10, borderTopWidth: StyleSheet.hairlineWidth },
  commentsToggleText: { fontSize: 13, fontWeight: "600" as const, flex: 1 },
  commentsSection: { borderTopWidth: StyleSheet.hairlineWidth },
  commentRow: { flexDirection: "row", gap: 10, paddingHorizontal: 16, paddingVertical: 8 },
  commentAvatar: { width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  commentInitial: { fontSize: 14, fontWeight: "700" as const },
  commentBody: { flex: 1 },
  commentNameRow: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 2 },
  commentName: { fontSize: 13, fontWeight: "700" as const },
  roleBadge: { paddingHorizontal: 6, paddingVertical: 1, borderRadius: 6 },
  roleBadgeText: { fontSize: 9, fontWeight: "700" as const },
  commentTime: { fontSize: 11 },
  commentText: { fontSize: 13, lineHeight: 18 },
  commentInputRow: { flexDirection: "row", gap: 8, padding: 12, borderTopWidth: StyleSheet.hairlineWidth },
  commentInput: { flex: 1, borderRadius: 18, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 8, fontSize: 13, height: 36 },
  commentSendBtn: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  emptyState: { alignItems: "center", paddingTop: 80, paddingHorizontal: 40 },
  emptyIcon: { width: 64, height: 64, borderRadius: 20, alignItems: "center", justifyContent: "center", marginBottom: 16 },
  emptyTitle: { fontSize: 18, fontWeight: "700" as const, marginBottom: 8 },
  emptyDesc: { fontSize: 14, textAlign: "center" as const, lineHeight: 20 },
});
