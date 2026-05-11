import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  Pressable,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
} from "react-native";
import { Stack } from "expo-router";
import { useMutation } from "@tanstack/react-query";
import { Scale, CheckCircle } from "lucide-react-native";
import { useTheme } from "@/hooks/useTheme";
import { feedbackApi } from "@/services/api";

export default function LawyerScreen() {
  const { colors } = useTheme();
  const [topic, setTopic] = useState("");
  const [question, setQuestion] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const sendMutation = useMutation({
    mutationFn: (data: { type: string; message: string }) => feedbackApi.send(data),
    onSuccess: () => {
      setSent(true);
    },
    onError: (err: Error) => {
      setLocalError(err.message);
    },
  });

  const handleSend = useCallback(() => {
    setLocalError(null);
    if (!question.trim()) {
      setLocalError("Введите текст вопроса");
      return;
    }
    const message = topic.trim() ? `${topic.trim()}\n\n${question.trim()}` : question.trim();
    sendMutation.mutate({ type: "problem", message: `[Вопрос юристу] ${message}` });
  }, [topic, question, sendMutation]);

  const handleReset = useCallback(() => {
    setSent(false);
    setTopic("");
    setQuestion("");
    setLocalError(null);
  }, []);

  if (sent) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <Stack.Screen options={{ title: "Вопрос юристу" }} />
        <View style={styles.successState}>
          <View style={[styles.successIcon, { backgroundColor: colors.success + "15" }]}>
            <CheckCircle size={40} color={colors.success} />
          </View>
          <Text style={[styles.successTitle, { color: colors.foreground }]}>Вопрос отправлен!</Text>
          <Text style={[styles.successDesc, { color: colors.mutedForeground }]}>
            Юрист ответит в разделе «Сообщения». Обычно ответ приходит в течение 24 часов.
          </Text>
          <Pressable
            style={({ pressed }) => [styles.newQuestionBtn, { backgroundColor: colors.primary, opacity: pressed ? 0.8 : 1 }]}
            onPress={handleReset}
          >
            <Text style={styles.newQuestionText}>Задать ещё вопрос</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.background }]}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <Stack.Screen options={{ title: "Вопрос юристу" }} />
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.infoCard, { backgroundColor: "#06b6d415", borderColor: "#06b6d430" }]}>
          <Scale size={20} color="#06b6d4" />
          <Text style={[styles.infoText, { color: colors.foreground }]}>
            Получите консультацию по юридическим вопросам банкротства физических лиц
          </Text>
        </View>

        {(localError || sendMutation.error) && (
          <View style={[styles.errorBanner, { backgroundColor: colors.destructive + "15", borderColor: colors.destructive + "30" }]}>
            <Text style={[styles.errorText, { color: colors.destructive }]}>
              {localError || sendMutation.error?.message}
            </Text>
          </View>
        )}

        <View style={styles.inputGroup}>
          <Text style={[styles.inputLabel, { color: colors.foreground }]}>Тема (необязательно)</Text>
          <TextInput
            style={[styles.textInput, { backgroundColor: colors.inputBackground, borderColor: colors.inputBorder, color: colors.foreground }]}
            placeholder="Например: Банкротство ИП"
            placeholderTextColor={colors.mutedForeground}
            value={topic}
            onChangeText={setTopic}
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={[styles.inputLabel, { color: colors.foreground }]}>Вопрос *</Text>
          <TextInput
            style={[styles.textArea, { backgroundColor: colors.inputBackground, borderColor: colors.inputBorder, color: colors.foreground }]}
            placeholder="Опишите вашу ситуацию или вопрос подробно..."
            placeholderTextColor={colors.mutedForeground}
            value={question}
            onChangeText={setQuestion}
            multiline
            numberOfLines={6}
            textAlignVertical="top"
          />
        </View>

        <Pressable
          style={({ pressed }) => [
            styles.submitBtn,
            { backgroundColor: colors.primary, opacity: pressed || sendMutation.isPending ? 0.8 : 1 },
          ]}
          onPress={handleSend}
          disabled={sendMutation.isPending}
          testID="send-lawyer-question"
        >
          {sendMutation.isPending ? (
            <ActivityIndicator color="#fff" size="small" />
          ) : (
            <Text style={styles.submitText}>Отправить вопрос</Text>
          )}
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 20, gap: 16, paddingBottom: 40 },
  successState: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 40 },
  successIcon: { width: 80, height: 80, borderRadius: 40, alignItems: "center", justifyContent: "center", marginBottom: 20 },
  successTitle: { fontSize: 22, fontWeight: "800" as const, marginBottom: 10 },
  successDesc: { fontSize: 14, textAlign: "center" as const, lineHeight: 20, marginBottom: 24 },
  newQuestionBtn: { height: 48, borderRadius: 14, alignItems: "center", justifyContent: "center", paddingHorizontal: 32 },
  newQuestionText: { color: "#fff", fontSize: 15, fontWeight: "700" as const },
  infoCard: { flexDirection: "row", alignItems: "center", gap: 12, borderRadius: 14, padding: 14, borderWidth: 1 },
  infoText: { flex: 1, fontSize: 13, lineHeight: 18 },
  errorBanner: { borderRadius: 12, padding: 12, borderWidth: 1 },
  errorText: { fontSize: 13, fontWeight: "600" as const, textAlign: "center" as const },
  inputGroup: { gap: 6 },
  inputLabel: { fontSize: 14, fontWeight: "600" as const, marginLeft: 2 },
  textInput: {
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    height: 50,
    fontSize: 15,
  },
  textArea: {
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingTop: 14,
    paddingBottom: 14,
    fontSize: 15,
    minHeight: 140,
  },
  submitBtn: { height: 52, borderRadius: 14, alignItems: "center", justifyContent: "center", marginTop: 8 },
  submitText: { color: "#fff", fontSize: 16, fontWeight: "800" as const },
});
