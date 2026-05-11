import React, { useState, useRef, useCallback, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  Pressable,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Stack, useLocalSearchParams } from "expo-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Send, User as UserIcon, Shield, Sparkles, X } from "lucide-react-native";
import { useTheme } from "@/hooks/useTheme";
import { conversationsApi } from "@/services/api";
import type { ConversationMessage } from "@/types";

function formatTime(dateStr: string): string {
  try {
    return new Date(dateStr).toLocaleTimeString("ru-RU", {
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

export default function ManagerConversationScreen() {
  const { colors } = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const queryClient = useQueryClient();
  const insets = useSafeAreaInsets();
  const flatListRef = useRef<FlatList>(null);
  const [input, setInput] = useState("");
  const [draftHint, setDraftHint] = useState<string | null>(null);

  const prevCount = useRef(0);

  const { data: rawMessages, isLoading } = useQuery({
    queryKey: ["manager-conversation-messages", id],
    queryFn: async () => {
      const res = await conversationsApi.messages(id!);
      if (res && typeof res === "object" && !Array.isArray(res) && "messages" in res) {
        return (res as unknown as { messages: ConversationMessage[] }).messages;
      }
      return Array.isArray(res) ? res : [];
    },
    enabled: !!id,
    refetchInterval: 5000,
    refetchIntervalInBackground: true,
  });

  const messages: ConversationMessage[] = Array.isArray(rawMessages) ? rawMessages : [];

  const sendMutation = useMutation({
    mutationFn: (text: string) => conversationsApi.send(id!, text),
    onSuccess: () => {
      setInput("");
      setDraftHint(null);
      void queryClient.invalidateQueries({ queryKey: ["manager-conversation-messages", id] });
      void queryClient.invalidateQueries({ queryKey: ["manager-conversations"] });
    },
    onError: (err: Error) => {
      Alert.alert("Ошибка", err.message);
    },
  });

  const draftMutation = useMutation({
    mutationFn: () => conversationsApi.generateDraft(id!),
    onSuccess: (resp) => {
      if (resp.draft) {
        setInput(resp.draft);
        setDraftHint(resp.classification ?? "AI-черновик готов — отредактируй и отправь");
      } else {
        Alert.alert("AI", "Черновик не сгенерирован");
      }
    },
    onError: (err: Error) => {
      Alert.alert("AI не смог", err.message);
    },
  });

  useEffect(() => {
    if (messages.length > prevCount.current && flatListRef.current) {
      setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 80);
    }
    prevCount.current = messages.length;
  }, [messages.length]);

  const renderMessage = useCallback(
    ({ item }: { item: ConversationMessage }) => {
      const isManager = item.senderType === "manager";
      const isSystem = item.senderType === "system";
      if (isSystem) {
        return (
          <View style={styles.systemRow}>
            <Text style={[styles.systemText, { color: colors.mutedForeground }]}>{item.text}</Text>
          </View>
        );
      }
      return (
        <View
          style={[
            styles.msgRow,
            { justifyContent: isManager ? "flex-end" : "flex-start" },
          ]}
        >
          {!isManager && (
            <View style={[styles.avatarSm, { backgroundColor: colors.primary + "20" }]}>
              <UserIcon size={14} color={colors.primary} />
            </View>
          )}
          <View
            style={[
              styles.bubble,
              {
                backgroundColor: isManager ? colors.primary : colors.card,
                borderColor: isManager ? colors.primary : colors.border,
              },
            ]}
          >
            <Text style={[styles.bubbleText, { color: isManager ? "#fff" : colors.foreground }]}>
              {item.text}
            </Text>
            <Text
              style={[
                styles.bubbleTime,
                { color: isManager ? "rgba(255,255,255,0.7)" : colors.mutedForeground },
              ]}
            >
              {formatTime(item.createdAt)}
            </Text>
          </View>
          {isManager && (
            <View style={[styles.avatarSm, { backgroundColor: colors.success + "20" }]}>
              <Shield size={14} color={colors.success} />
            </View>
          )}
        </View>
      );
    },
    [colors]
  );

  const canSend = input.trim().length > 0 && !sendMutation.isPending;
  const canDraft = !draftMutation.isPending && !sendMutation.isPending;

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.background }]}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      keyboardVerticalOffset={Platform.OS === "ios" ? 80 : 0}
    >
      <Stack.Screen options={{ title: "Диалог" }} />

      {isLoading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <FlatList
          ref={flatListRef}
          data={messages}
          keyExtractor={(item) => item.id}
          renderItem={renderMessage}
          contentContainerStyle={styles.listContent}
          onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: false })}
        />
      )}

      {draftHint && (
        <View style={[styles.draftHint, { backgroundColor: "#8b5cf615", borderColor: "#8b5cf640" }]}>
          <Sparkles size={12} color="#8b5cf6" />
          <Text style={[styles.draftHintText, { color: "#8b5cf6" }]} numberOfLines={1}>
            {draftHint}
          </Text>
          <Pressable onPress={() => setDraftHint(null)} hitSlop={8}>
            <X size={14} color="#8b5cf6" />
          </Pressable>
        </View>
      )}

      <View
        style={[
          styles.inputBar,
          { backgroundColor: colors.card, borderTopColor: colors.border, paddingBottom: insets.bottom > 0 ? insets.bottom : 12 },
        ]}
      >
        <Pressable
          style={({ pressed }) => [
            styles.draftBtn,
            {
              backgroundColor: canDraft ? "#8b5cf6" + "20" : colors.muted,
              opacity: pressed ? 0.6 : 1,
            },
          ]}
          onPress={() => canDraft && draftMutation.mutate()}
          disabled={!canDraft}
        >
          {draftMutation.isPending ? (
            <ActivityIndicator size="small" color="#8b5cf6" />
          ) : (
            <Sparkles size={18} color={canDraft ? "#8b5cf6" : colors.mutedForeground} />
          )}
        </Pressable>
        <TextInput
          style={[
            styles.input,
            {
              backgroundColor: colors.inputBackground,
              borderColor: colors.inputBorder,
              color: colors.foreground,
            },
          ]}
          placeholder="Сообщение..."
          placeholderTextColor={colors.mutedForeground}
          value={input}
          onChangeText={setInput}
          multiline
        />
        <Pressable
          style={({ pressed }) => [
            styles.sendBtn,
            { backgroundColor: canSend ? colors.primary : colors.muted, opacity: pressed ? 0.7 : 1 },
          ]}
          onPress={() => canSend && sendMutation.mutate(input.trim())}
          disabled={!canSend}
        >
          {sendMutation.isPending ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <Send size={18} color={canSend ? "#fff" : colors.mutedForeground} />
          )}
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  centered: { flex: 1, alignItems: "center", justifyContent: "center" },
  listContent: { padding: 16, gap: 8 },
  msgRow: { flexDirection: "row", alignItems: "flex-end", gap: 8 },
  avatarSm: { width: 24, height: 24, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  bubble: { maxWidth: "78%" as unknown as number, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 8, borderWidth: 1 },
  bubbleText: { fontSize: 14, lineHeight: 19 },
  bubbleTime: { fontSize: 10, marginTop: 4, alignSelf: "flex-end" as const },
  systemRow: { alignItems: "center", paddingVertical: 4 },
  systemText: { fontSize: 11, fontStyle: "italic" as const },
  draftHint: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginHorizontal: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  draftHintText: { fontSize: 12, fontWeight: "600" as const, flex: 1 },
  inputBar: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 8,
    paddingHorizontal: 12,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  draftBtn: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  input: {
    flex: 1,
    minHeight: 40,
    maxHeight: 120,
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 9,
    fontSize: 14,
  },
  sendBtn: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
});
