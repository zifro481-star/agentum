import React, { useState, useCallback, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  Pressable,
  ScrollView,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { Stack, useRouter } from "expo-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { User, Phone, Mail, MapPin, MessageSquare } from "lucide-react-native";
import { useTheme } from "@/hooks/useTheme";
import { leadsApi } from "@/services/api";
import type { CreateLeadRequest } from "@/types";

export default function CreateLeadScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const queryClient = useQueryClient();

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [city, setCity] = useState("");
  const [comment, setComment] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);

  const createMutation = useMutation({
    mutationFn: (data: CreateLeadRequest) => leadsApi.create(data),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["leads"] });
      void queryClient.invalidateQueries({ queryKey: ["stats"] });
      Alert.alert("Успех", "Лид успешно создан", [
        { text: "OK", onPress: () => router.back() },
      ]);
    },
    onError: (err: Error) => {
      setLocalError(err.message);
    },
  });

  const handleCreate = useCallback(() => {
    setLocalError(null);
    if (!fullName.trim()) { setLocalError("Введите ФИО клиента"); return; }
    if (!phone.trim()) { setLocalError("Введите телефон клиента"); return; }
    const phoneClean = phone.trim().replace(/[\s\-()]/g, "");
    if (!/^\+?\d{10,15}$/.test(phoneClean)) { setLocalError("Введите корректный номер телефона"); return; }
    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) { setLocalError("Введите корректный email"); return; }

    const data: CreateLeadRequest = {
      fullName: fullName.trim(),
      phone: phone.trim(),
      source: "partner",
    };
    if (email.trim()) data.email = email.trim();
    if (city.trim()) data.city = city.trim();
    if (comment.trim()) data.comment = comment.trim();

    createMutation.mutate(data);
  }, [fullName, phone, email, city, comment, createMutation]);

  const fields = [
    { label: "ФИО клиента *", value: fullName, setter: setFullName, icon: User, placeholder: "Иванов Иван Иванович", keyboardType: "default" as const },
    { label: "Телефон *", value: phone, setter: setPhone, icon: Phone, placeholder: "+7 (999) 123-45-67", keyboardType: "phone-pad" as const },
    { label: "Email", value: email, setter: setEmail, icon: Mail, placeholder: "client@example.com", keyboardType: "email-address" as const },
    { label: "Город", value: city, setter: setCity, icon: MapPin, placeholder: "Москва", keyboardType: "default" as const },
  ];

  const scrollRef = useRef<ScrollView>(null);

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.background }]}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      keyboardVerticalOffset={Platform.OS === "ios" ? 90 : 0}
    >
      <Stack.Screen options={{ title: "Передать доверителя" }} />
      <ScrollView
        ref={scrollRef}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        automaticallyAdjustKeyboardInsets
      >
        {(localError || createMutation.error) && (
          <View style={[styles.errorBanner, { backgroundColor: colors.destructive + "15", borderColor: colors.destructive + "30" }]}>
            <Text style={[styles.errorText, { color: colors.destructive }]}>
              {localError || createMutation.error?.message}
            </Text>
          </View>
        )}

        {fields.map((field, idx) => {
          const Icon = field.icon;
          return (
            <View key={idx} style={styles.inputGroup}>
              <Text style={[styles.inputLabel, { color: colors.foreground }]}>{field.label}</Text>
              <View style={[styles.inputContainer, { backgroundColor: colors.inputBackground, borderColor: colors.inputBorder }]}>
                <Icon size={18} color={colors.mutedForeground} />
                <TextInput
                  style={[styles.input, { color: colors.foreground }]}
                  placeholder={field.placeholder}
                  placeholderTextColor={colors.mutedForeground}
                  value={field.value}
                  onChangeText={field.setter}
                  keyboardType={field.keyboardType}
                  autoCapitalize={field.keyboardType === "email-address" ? "none" : "words"}
                />
              </View>
            </View>
          );
        })}

        <View style={styles.inputGroup}>
          <Text style={[styles.inputLabel, { color: colors.foreground }]}>Комментарий</Text>
          <View style={[styles.textAreaContainer, { backgroundColor: colors.inputBackground, borderColor: colors.inputBorder }]}>
            <MessageSquare size={18} color={colors.mutedForeground} style={styles.textAreaIcon} />
            <TextInput
              style={[styles.textArea, { color: colors.foreground }]}
              placeholder="Описание ситуации клиента..."
              placeholderTextColor={colors.mutedForeground}
              value={comment}
              onChangeText={setComment}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
              onFocus={() => {
                setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 200);
              }}
            />
          </View>
        </View>

        <Pressable
          style={({ pressed }) => [
            styles.submitButton,
            { backgroundColor: colors.primary, opacity: pressed || createMutation.isPending ? 0.8 : 1 },
          ]}
          onPress={handleCreate}
          disabled={createMutation.isPending}
          testID="submit-lead"
        >
          {createMutation.isPending ? (
            <ActivityIndicator color="#fff" size="small" />
          ) : (
            <Text style={styles.submitText}>Передать</Text>
          )}
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 20, gap: 16, paddingBottom: 120 },
  errorBanner: { borderRadius: 12, padding: 12, borderWidth: 1 },
  errorText: { fontSize: 13, fontWeight: "600" as const, textAlign: "center" as const },
  inputGroup: { gap: 6 },
  inputLabel: { fontSize: 14, fontWeight: "600" as const, marginLeft: 2 },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    height: 50,
    gap: 10,
  },
  input: { flex: 1, fontSize: 15, height: "100%" as unknown as number },
  textAreaContainer: {
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingTop: 14,
    paddingBottom: 14,
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
  },
  textAreaIcon: { marginTop: 2 },
  textArea: { flex: 1, fontSize: 15, minHeight: 80 },
  submitButton: {
    height: 52,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 8,
  },
  submitText: { color: "#fff", fontSize: 16, fontWeight: "800" as const },
});
