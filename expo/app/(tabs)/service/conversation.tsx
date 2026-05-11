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
  InputAccessoryView,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Stack, useLocalSearchParams } from "expo-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Send, User, Shield } from "lucide-react-native";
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

export default function ConversationScreen() {
  const { colors } = useTheme();
  const { id, name } = useLocalSearchParams<{ id: string; name: string }>();
  const queryClient = useQueryClient();
  const insets = useSafeAreaInsets();
  const flatListRef = useRef<FlatList>(null);
  const [input, setInput] = useState("");

  const prevMessageCount = useRef(0);

  const { data: rawMessages, isLoading } = useQuery({
    queryKey: ["conversation-messages", id],
    queryFn: async () => {
      const res = await conversationsApi.messages(id!);
      if (res && typeof res === "object" && "messages" in res) {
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
    onMutate: async (text) => {
      await queryClient.cancelQueries({ queryKey: ["conversation-messages", id] });
      const previous = queryClient.getQueryData(["conversation-messages", id]);
      const optimistic: ConversationMessage = {
        id: `temp-${Date.now()}`,
        text,
        senderType: "agent",
        createdAt: new Date().toISOString(),
      };
      queryClient.setQueryData(["conversation-messages", id], (old: ConversationMessage[] | undefined) => {
        const prev = Array.isArray(old) ? old : [];
        return [...prev, optimistic];
      });
      return { previous };
    },
    onError: (_err, _text, context) => {
      if (context?.previous) {
        queryClient.setQueryData(["conversation-messages", id], context.previous);
      }
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: ["conversation-messages", id] });
      void queryClient.invalidateQueries({ queryKey: ["conversations"] });
    },
  });

  const handleSend = useCallback(() => {
    const text = input.trim();
    if (!text || sendMutation.isPending) return;
    setInput("");
    sendMutation.mutate(text);
  }, [input, sendMutation]);

  const scrollToBottom = useCallback(() => {
    setTimeout(() => {
      flatListRef.current?.scrollToEnd({ animated: true });
    }, 100);
  }, []);

  useEffect(() => {
    if (messages.length > 0 && messages.length !== prevMessageCount.current) {
      prevMessageCount.current = messages.length;
      scrollToBottom();
    }
  }, [messages.length, scrollToBottom]);

  const renderMessage = useCallback(
    ({ item }: { item: ConversationMessage }) => {
      const isAgent = item.senderType === "agent";
      const isSystem = item.senderType === "system";

      if (isSystem) {
        return (
          <View style={styles.systemMsgRow}>
            <View style={[styles.systemBubble, { backgroundColor: colors.muted }]}>
              <Text style={[styles.systemText, { color: colors.mutedForeground }]}>
                {item.text}
              </Text>
            </View>
          </View>
        );
      }

      return (
        <View
          style={[
            styles.messageRow,
            isAgent ? styles.messageRowRight : styles.messageRowLeft,
          ]}
        >
          {!isAgent && (
            <View style={[styles.avatarSmall, { backgroundColor: "#06b6d420" }]}>
              <Shield size={14} color="#06b6d4" />
            </View>
          )}
          <View
            style={[
              styles.bubble,
              isAgent
                ? [styles.agentBubble, { backgroundColor: colors.primary }]
                : [
                    styles.managerBubble,
                    { backgroundColor: colors.card, borderColor: colors.border },
                  ],
            ]}
          >
            <Text
              style={[
                styles.bubbleText,
                { color: isAgent ? "#fff" : colors.foreground },
              ]}
            >
              {item.text}
            </Text>
            <Text
              style={[
                styles.timeText,
                {
                  color: isAgent ? "rgba(255,255,255,0.6)" : colors.mutedForeground,
                },
              ]}
            >
              {formatTime(item.createdAt)}
            </Text>
          </View>
          {isAgent && (
            <View style={[styles.avatarSmall, { backgroundColor: colors.primary + "20" }]}>
              <User size={14} color={colors.primary} />
            </View>
          )}
        </View>
      );
    },
    [colors]
  );

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.background }]}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      keyboardVerticalOffset={90}
    >
      <Stack.Screen options={{ title: name || "Диалог" }} />

      {isLoading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : messages.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
            Нет сообщений. Начните диалог.
          </Text>
        </View>
      ) : (
        <FlatList
          ref={flatListRef}
          data={messages}
          keyExtractor={(item) => item.id}
          renderItem={renderMessage}
          contentContainerStyle={styles.messagesList}
          showsVerticalScrollIndicator={false}
          onContentSizeChange={scrollToBottom}
        />
      )}

      <View
        style={[
          styles.inputBar,
          { backgroundColor: colors.card, borderTopColor: colors.border, paddingBottom: Math.max(12, insets.bottom) },
        ]}
      >
        <TextInput
          style={[
            styles.textInput,
            {
              backgroundColor: colors.inputBackground,
              borderColor: colors.inputBorder,
              color: colors.foreground,
            },
          ]}
          placeholder="Написать сообщение..."
          placeholderTextColor={colors.mutedForeground}
          value={input}
          onChangeText={setInput}
          multiline
          maxLength={2000}
          testID="message-input"
        />
        <Pressable
          style={({ pressed }) => [
            styles.sendBtn,
            {
              backgroundColor: input.trim() ? colors.primary : colors.muted,
              opacity: pressed ? 0.7 : 1,
            },
          ]}
          onPress={handleSend}
          disabled={!input.trim() || sendMutation.isPending}
          testID="message-send"
        >
          {sendMutation.isPending ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <Send
              size={18}
              color={input.trim() ? "#fff" : colors.mutedForeground}
            />
          )}
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  centered: { flex: 1, alignItems: "center", justifyContent: "center" },
  emptyState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 40,
  },
  emptyText: { fontSize: 14, textAlign: "center" as const },
  messagesList: { padding: 16, paddingBottom: 8 },
  messageRow: {
    flexDirection: "row",
    marginBottom: 10,
    alignItems: "flex-end",
    gap: 8,
  },
  messageRowLeft: { justifyContent: "flex-start" },
  messageRowRight: { justifyContent: "flex-end" },
  systemMsgRow: { alignItems: "center", marginBottom: 10 },
  systemBubble: { borderRadius: 12, paddingHorizontal: 14, paddingVertical: 6 },
  systemText: { fontSize: 12, textAlign: "center" as const },
  avatarSmall: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  bubble: {
    maxWidth: "75%",
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  agentBubble: { borderBottomRightRadius: 4 },
  managerBubble: { borderBottomLeftRadius: 4, borderWidth: 1 },
  bubbleText: { fontSize: 14, lineHeight: 20 },
  timeText: { fontSize: 10, marginTop: 4, textAlign: "right" as const },
  inputBar: {
    flexDirection: "row",
    alignItems: "flex-end",
    padding: 12,
    gap: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  textInput: {
    flex: 1,
    borderRadius: 20,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: 14,
    maxHeight: 100,
    minHeight: 40,
  },
  sendBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
});
