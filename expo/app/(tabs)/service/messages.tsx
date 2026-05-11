import React, { useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  ActivityIndicator,
  RefreshControl,
  Alert,
} from "react-native";
import { Stack, useRouter } from "expo-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { MessageSquare, Send } from "lucide-react-native";
import { useTheme } from "@/hooks/useTheme";
import { conversationsApi } from "@/services/api";
import type { Conversation } from "@/types";

function formatTime(dateStr: string): string {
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

export default function MessagesScreen() {
  const { colors } = useTheme();
  const router = useRouter();

  const { data: rawData, isLoading, error, refetch, isRefetching } = useQuery({
    queryKey: ["conversations"],
    queryFn: conversationsApi.list,
    refetchInterval: 15000,
    refetchIntervalInBackground: true,
  });

  const queryClient = useQueryClient();
  const conversations: Conversation[] = (Array.isArray(rawData) ? rawData : []).map((c) => ({
    ...c,
    participantName: c.participantName || c.managerName || "Менеджер",
  }));

  const createMutation = useMutation({
    mutationFn: () => conversationsApi.create(),
    onSuccess: (conv: any) => {
      void queryClient.invalidateQueries({ queryKey: ["conversations"] });
      const displayName = conv.participantName || conv.managerName || "Менеджер";
      router.push({
        pathname: "/service/conversation",
        params: { id: conv.id, name: displayName },
      } as never);
    },
    onError: (err: Error) => {
      Alert.alert("Ошибка", err.message);
    },
  });

  const renderConversation = useCallback(
    ({ item }: { item: Conversation }) => (
      <Pressable
        style={({ pressed }) => [
          styles.convCard,
          { backgroundColor: colors.card, borderColor: colors.border, opacity: pressed ? 0.7 : 1 },
        ]}
        onPress={() =>
          router.push({
            pathname: "/service/conversation",
            params: { id: item.id, name: item.participantName },
          } as never)
        }
      >
        <View style={[styles.convAvatar, { backgroundColor: colors.primary + "20" }]}>
          <Text style={[styles.convInitial, { color: colors.primary }]}>
            {(item.participantName ?? "М").charAt(0).toUpperCase()}
          </Text>
        </View>
        <View style={styles.convInfo}>
          <View style={styles.convNameRow}>
            <Text style={[styles.convName, { color: colors.foreground }]} numberOfLines={1}>
              {item.participantName || "Менеджер"}
            </Text>
            <Text style={[styles.convTime, { color: colors.mutedForeground }]}>
              {item.lastMessageAt ? formatTime(item.lastMessageAt) : ""}
            </Text>
          </View>
          <View style={styles.convMsgRow}>
            <Text style={[styles.convMsg, { color: colors.mutedForeground }]} numberOfLines={1}>
              {item.lastMessage ?? ""}
            </Text>
            {item.unreadCount > 0 && (
              <View style={[styles.unreadBadge, { backgroundColor: colors.primary }]}>
                <Text style={styles.unreadText}>{item.unreadCount}</Text>
              </View>
            )}
          </View>
        </View>
      </Pressable>
    ),
    [colors, router]
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Stack.Screen options={{ title: "Сообщения" }} />
      {isLoading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : error ? (
        <View style={styles.centered}>
          <MessageSquare size={32} color={colors.mutedForeground} />
          <Text style={[styles.emptyTitle, { color: colors.foreground, marginTop: 16 }]}>
            Не удалось загрузить сообщения
          </Text>
          <Pressable onPress={() => void refetch()} style={{ marginTop: 12 }}>
            <Text style={{ color: colors.primary, fontSize: 15, fontWeight: "600" }}>
              Повторить
            </Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={conversations}
          keyExtractor={(item) => item.id}
          renderItem={renderConversation}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => void refetch()} />}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <View style={[styles.emptyIcon, { backgroundColor: "#3b82f615" }]}>
                <MessageSquare size={32} color="#3b82f6" />
              </View>
              <Text style={[styles.emptyTitle, { color: colors.foreground }]}>Нет активных диалогов</Text>
              <Text style={[styles.emptyDesc, { color: colors.mutedForeground }]}>
                Напишите вашему менеджеру — диалог будет создан автоматически
              </Text>
              <Pressable
                style={({ pressed }) => [
                  styles.createBtn,
                  { backgroundColor: colors.primary, opacity: pressed || createMutation.isPending ? 0.7 : 1 },
                ]}
                onPress={() => createMutation.mutate()}
                disabled={createMutation.isPending}
              >
                {createMutation.isPending ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <>
                    <Send size={16} color="#fff" />
                    <Text style={styles.createBtnText}>Написать менеджеру</Text>
                  </>
                )}
              </Pressable>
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
  convCard: { flexDirection: "row", alignItems: "center", borderRadius: 14, padding: 14, borderWidth: 1, gap: 12 },
  convAvatar: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
  convInitial: { fontSize: 18, fontWeight: "700" as const },
  convInfo: { flex: 1 },
  convNameRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 4 },
  convName: { fontSize: 15, fontWeight: "600" as const, flex: 1, marginRight: 8 },
  convTime: { fontSize: 12 },
  convMsgRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  convMsg: { fontSize: 13, flex: 1, marginRight: 8 },
  unreadBadge: { minWidth: 20, height: 20, borderRadius: 10, alignItems: "center", justifyContent: "center", paddingHorizontal: 6 },
  unreadText: { color: "#fff", fontSize: 11, fontWeight: "700" as const },
  emptyState: { alignItems: "center", paddingTop: 80, paddingHorizontal: 40 },
  emptyIcon: { width: 64, height: 64, borderRadius: 20, alignItems: "center", justifyContent: "center", marginBottom: 16 },
  emptyTitle: { fontSize: 18, fontWeight: "700" as const, marginBottom: 8 },
  emptyDesc: { fontSize: 14, textAlign: "center" as const, lineHeight: 20 },
  createBtn: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 16, paddingHorizontal: 24, height: 44, borderRadius: 12 },
  createBtnText: { color: "#fff", fontSize: 15, fontWeight: "700" as const },
});
