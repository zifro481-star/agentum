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
import { Stack } from "expo-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Send, Trash2, Bot, User } from "lucide-react-native";
import { useTheme } from "@/hooks/useTheme";
import { chatApi } from "@/services/api";
import type { ChatMessage } from "@/types";

export default function AiChatScreen() {
  const { colors } = useTheme();
  const queryClient = useQueryClient();
  const flatListRef = useRef<FlatList>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);

  const { isLoading: historyLoading } = useQuery({
    queryKey: ["chat-history"],
    queryFn: chatApi.history,
    staleTime: 0,
  });

  useEffect(() => {
    const cached = queryClient.getQueryData<ChatMessage[]>(["chat-history"]);
    if (cached && cached.length > 0) {
      setMessages(cached);
    }
  }, [historyLoading, queryClient]);

  const saveMutation = useMutation({
    mutationFn: (msg: ChatMessage) => chatApi.saveMessage(msg),
  });

  const clearMutation = useMutation({
    mutationFn: () => chatApi.clearHistory(),
    onSuccess: () => {
      setMessages([]);
      void queryClient.invalidateQueries({ queryKey: ["chat-history"] });
    },
  });

  const scrollToBottom = useCallback(() => {
    setTimeout(() => {
      flatListRef.current?.scrollToEnd({ animated: true });
    }, 100);
  }, []);

  const handleSend = useCallback(async () => {
    const text = input.trim();
    if (!text || isStreaming) return;

    const userMsg: ChatMessage = { role: "user", content: text };
    const updatedMessages = [...messages, userMsg];
    setMessages(updatedMessages);
    setInput("");
    setIsStreaming(true);
    scrollToBottom();

    saveMutation.mutate(userMsg);

    try {
      setMessages((prev) => [...prev, { role: "assistant", content: "Думаю..." }]);
      scrollToBottom();

      const result = await chatApi.sendSync(updatedMessages);
      const assistantContent = result.content || "Не удалось получить ответ.";

      setMessages((prev) => {
        const next = [...prev];
        if (next.length > 0 && next[next.length - 1].role === "assistant") {
          next[next.length - 1] = { role: "assistant", content: assistantContent };
        }
        return next;
      });
      scrollToBottom();
      saveMutation.mutate({ role: "assistant", content: assistantContent });
    } catch (err) {
      console.log("[Chat] Error:", err);
      setMessages((prev) => {
        const next = [...prev];
        if (next.length > 0 && next[next.length - 1].role === "assistant") {
          next[next.length - 1] = { role: "assistant", content: "Произошла ошибка. Попробуйте ещё раз." };
        }
        return next;
      });
    } finally {
      setIsStreaming(false);
    }
  }, [input, messages, isStreaming, saveMutation, scrollToBottom]);

  const handleClear = useCallback(() => {
    Alert.alert("Очистить историю", "Удалить все сообщения?", [
      { text: "Отмена", style: "cancel" },
      { text: "Удалить", style: "destructive", onPress: () => clearMutation.mutate() },
    ]);
  }, [clearMutation]);

  const renderMessage = useCallback(
    ({ item }: { item: ChatMessage }) => {
      const isUser = item.role === "user";
      return (
        <View style={[styles.messageRow, isUser ? styles.messageRowRight : styles.messageRowLeft]}>
          {!isUser && (
            <View style={[styles.avatarSmall, { backgroundColor: "#8b5cf620" }]}>
              <Bot size={14} color="#8b5cf6" />
            </View>
          )}
          <View
            style={[
              styles.bubble,
              isUser
                ? [styles.userBubble, { backgroundColor: colors.primary }]
                : [styles.assistantBubble, { backgroundColor: colors.card, borderColor: colors.border }],
            ]}
          >
            <Text
              style={[
                styles.bubbleText,
                { color: isUser ? "#fff" : colors.foreground },
              ]}
              selectable
            >
              {item.content || "..."}
            </Text>
          </View>
          {isUser && (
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
      <Stack.Screen
        options={{
          title: "ИИ-помощник",
          headerRight: () =>
            messages.length > 0 ? (
              <Pressable onPress={handleClear} hitSlop={8} style={{ marginRight: 4 }}>
                <Trash2 size={20} color={colors.destructive} />
              </Pressable>
            ) : null,
        }}
      />

      {historyLoading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : messages.length === 0 ? (
        <View style={styles.emptyState}>
          <View style={[styles.emptyIcon, { backgroundColor: "#8b5cf615" }]}>
            <Bot size={32} color="#8b5cf6" />
          </View>
          <Text style={[styles.emptyTitle, { color: colors.foreground }]}>ИИ-помощник</Text>
          <Text style={[styles.emptyDesc, { color: colors.mutedForeground }]}>
            Задайте вопрос по банкротству физических лиц или работе платформы
          </Text>
        </View>
      ) : (
        <FlatList
          ref={flatListRef}
          data={messages}
          keyExtractor={(_, idx) => String(idx)}
          renderItem={renderMessage}
          contentContainerStyle={styles.messagesList}
          showsVerticalScrollIndicator={false}
          onContentSizeChange={() => scrollToBottom()}
        />
      )}

      <View style={[styles.inputBar, { backgroundColor: colors.card, borderTopColor: colors.border }]}>
        <TextInput
          style={[styles.textInput, { backgroundColor: colors.inputBackground, borderColor: colors.inputBorder, color: colors.foreground }]}
          placeholder="Введите вопрос..."
          placeholderTextColor={colors.mutedForeground}
          value={input}
          onChangeText={setInput}
          multiline
          maxLength={2000}
          editable={!isStreaming}
          testID="chat-input"
        />
        <Pressable
          style={({ pressed }) => [
            styles.sendBtn,
            { backgroundColor: input.trim() ? colors.primary : colors.muted, opacity: pressed ? 0.7 : 1 },
          ]}
          onPress={() => void handleSend()}
          disabled={!input.trim() || isStreaming}
          testID="chat-send"
        >
          {isStreaming ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <Send size={18} color={input.trim() ? "#fff" : colors.mutedForeground} />
          )}
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  centered: { flex: 1, alignItems: "center", justifyContent: "center" },
  emptyState: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 40 },
  emptyIcon: { width: 64, height: 64, borderRadius: 20, alignItems: "center", justifyContent: "center", marginBottom: 16 },
  emptyTitle: { fontSize: 20, fontWeight: "700" as const, marginBottom: 8 },
  emptyDesc: { fontSize: 14, textAlign: "center" as const, lineHeight: 20 },
  messagesList: { padding: 16, paddingBottom: 8 },
  messageRow: { flexDirection: "row", marginBottom: 12, alignItems: "flex-end", gap: 8 },
  messageRowLeft: { justifyContent: "flex-start" },
  messageRowRight: { justifyContent: "flex-end" },
  avatarSmall: { width: 28, height: 28, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  bubble: { maxWidth: "75%", borderRadius: 16, paddingHorizontal: 14, paddingVertical: 10 },
  userBubble: { borderBottomRightRadius: 4 },
  assistantBubble: { borderBottomLeftRadius: 4, borderWidth: 1 },
  bubbleText: { fontSize: 14, lineHeight: 20 },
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
