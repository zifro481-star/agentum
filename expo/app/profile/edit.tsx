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
  Alert,
} from "react-native";
import { Stack, useRouter } from "expo-router";
import { useMutation } from "@tanstack/react-query";
import { useTheme } from "@/hooks/useTheme";
import { useAuth } from "@/contexts/AuthContext";
import { profileApi } from "@/services/api";
import type { UpdateProfileRequest } from "@/types";

const GENDER_OPTIONS = [
  { value: "male" as const, label: "Мужской" },
  { value: "female" as const, label: "Женский" },
  { value: "not_specified" as const, label: "Не указан" },
];

const MESSENGER_OPTIONS = [
  { value: "telegram" as const, label: "Telegram" },
  { value: "max" as const, label: "Max" },
  { value: "vk" as const, label: "VK" },
];

export default function EditProfileScreen() {
  const { colors } = useTheme();
  const { user, refreshProfile } = useAuth();
  const router = useRouter();

  const [fullName, setFullName] = useState(user?.fullName ?? "");
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [city, setCity] = useState(user?.city ?? "");
  const [specialization, setSpecialization] = useState(user?.specialization ?? "");
  const [gender, setGender] = useState<"male" | "female" | "not_specified">(user?.gender ?? "not_specified");
  const [birthDay, setBirthDay] = useState(user?.birthDay ? String(user.birthDay) : "");
  const [birthMonth, setBirthMonth] = useState(user?.birthMonth ? String(user.birthMonth) : "");
  const [birthYear, setBirthYear] = useState(user?.birthYear ? String(user.birthYear) : "");
  const [profession, setProfession] = useState(user?.profession ?? "");
  const [messenger, setMessenger] = useState<"telegram" | "max" | "vk">(user?.preferredMessenger ?? "telegram");
  const [localError, setLocalError] = useState<string | null>(null);

  const updateMutation = useMutation({
    mutationFn: (data: UpdateProfileRequest) => profileApi.update(user?.id ?? "", data),
    onSuccess: async () => {
      await refreshProfile();
      Alert.alert("Успех", "Профиль обновлён", [{ text: "OK", onPress: () => router.back() }]);
    },
    onError: (err: Error) => {
      setLocalError(err.message);
    },
  });

  const handleSave = useCallback(() => {
    setLocalError(null);
    if (!fullName.trim()) { setLocalError("Введите ФИО"); return; }
    if (phone.trim()) {
      const phoneClean = phone.trim().replace(/[\s\-()]/g, "");
      if (!/^\+?\d{10,15}$/.test(phoneClean)) { setLocalError("Введите корректный номер телефона"); return; }
    }

    const data: UpdateProfileRequest = {
      fullName: fullName.trim(),
      phone: phone.trim() || undefined,
      city: city.trim() || undefined,
      specialization: specialization.trim() || undefined,
      gender,
      profession: profession.trim() || undefined,
      preferredMessenger: messenger,
    };

    const day = parseInt(birthDay, 10);
    if (birthDay.trim() && !isNaN(day) && day >= 1 && day <= 31) data.birthDay = day;
    const month = parseInt(birthMonth, 10);
    if (birthMonth.trim() && !isNaN(month) && month >= 1 && month <= 12) data.birthMonth = month;
    const year = parseInt(birthYear, 10);
    if (birthYear.trim() && !isNaN(year) && year > 1900 && year < 2010) data.birthYear = year;

    updateMutation.mutate(data);
  }, [fullName, phone, city, specialization, gender, birthDay, birthMonth, birthYear, profession, messenger, updateMutation]);

  const textFields = [
    { label: "ФИО *", value: fullName, setter: setFullName, placeholder: "Иванов Иван Иванович", keyboardType: "default" as const },
    { label: "Телефон", value: phone, setter: setPhone, placeholder: "+7 (999) 123-45-67", keyboardType: "phone-pad" as const },
    { label: "Город", value: city, setter: setCity, placeholder: "Москва", keyboardType: "default" as const },
    { label: "Специализация", value: specialization, setter: setSpecialization, placeholder: "Банкротство ФЛ", keyboardType: "default" as const },
    { label: "Профессия", value: profession, setter: setProfession, placeholder: "Юрист, риелтор...", keyboardType: "default" as const },
  ];

  const MONTHS = [
    { value: "1", label: "Январь" }, { value: "2", label: "Февраль" }, { value: "3", label: "Март" },
    { value: "4", label: "Апрель" }, { value: "5", label: "Май" }, { value: "6", label: "Июнь" },
    { value: "7", label: "Июль" }, { value: "8", label: "Август" }, { value: "9", label: "Сентябрь" },
    { value: "10", label: "Октябрь" }, { value: "11", label: "Ноябрь" }, { value: "12", label: "Декабрь" },
  ];

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.background }]}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <Stack.Screen options={{ title: "Редактировать" }} />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        {(localError || updateMutation.error) && (
          <View style={[styles.errorBanner, { backgroundColor: colors.destructive + "15", borderColor: colors.destructive + "30" }]}>
            <Text style={[styles.errorText, { color: colors.destructive }]}>
              {localError || updateMutation.error?.message}
            </Text>
          </View>
        )}

        {textFields.map((field, idx) => (
          <View key={idx} style={styles.inputGroup}>
            <Text style={[styles.inputLabel, { color: colors.foreground }]}>{field.label}</Text>
            <TextInput
              style={[styles.textInput, { backgroundColor: colors.inputBackground, borderColor: colors.inputBorder, color: colors.foreground }]}
              placeholder={field.placeholder}
              placeholderTextColor={colors.mutedForeground}
              value={field.value}
              onChangeText={field.setter}
              keyboardType={field.keyboardType}
            />
          </View>
        ))}

        <View style={styles.inputGroup}>
          <Text style={[styles.inputLabel, { color: colors.foreground }]}>Дата рождения</Text>
          <View style={styles.birthRow}>
            <TextInput
              style={[styles.birthInput, { backgroundColor: colors.inputBackground, borderColor: colors.inputBorder, color: colors.foreground }]}
              placeholder="День"
              placeholderTextColor={colors.mutedForeground}
              value={birthDay}
              onChangeText={setBirthDay}
              keyboardType="numeric"
              maxLength={2}
            />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.monthScroll} contentContainerStyle={styles.monthScrollContent}>
              {MONTHS.map((m) => (
                <Pressable
                  key={m.value}
                  style={[
                    styles.monthChip,
                    {
                      backgroundColor: birthMonth === m.value ? colors.primary : colors.muted,
                      borderColor: birthMonth === m.value ? colors.primary : colors.border,
                    },
                  ]}
                  onPress={() => setBirthMonth(birthMonth === m.value ? "" : m.value)}
                >
                  <Text style={[styles.monthChipText, { color: birthMonth === m.value ? "#fff" : colors.mutedForeground }]}>
                    {m.label.slice(0, 3)}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
            <TextInput
              style={[styles.birthInput, { backgroundColor: colors.inputBackground, borderColor: colors.inputBorder, color: colors.foreground }]}
              placeholder="Год"
              placeholderTextColor={colors.mutedForeground}
              value={birthYear}
              onChangeText={setBirthYear}
              keyboardType="numeric"
              maxLength={4}
            />
          </View>
        </View>

        <View style={styles.inputGroup}>
          <Text style={[styles.inputLabel, { color: colors.foreground }]}>Пол</Text>
          <View style={styles.optionsRow}>
            {GENDER_OPTIONS.map((opt) => (
              <Pressable
                key={opt.value}
                style={[
                  styles.optionChip,
                  {
                    backgroundColor: gender === opt.value ? colors.primary : colors.muted,
                    borderColor: gender === opt.value ? colors.primary : colors.border,
                  },
                ]}
                onPress={() => setGender(opt.value)}
              >
                <Text style={[styles.optionText, { color: gender === opt.value ? "#fff" : colors.mutedForeground }]}>
                  {opt.label}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        <View style={styles.inputGroup}>
          <Text style={[styles.inputLabel, { color: colors.foreground }]}>Мессенджер</Text>
          <View style={styles.optionsRow}>
            {MESSENGER_OPTIONS.map((opt) => (
              <Pressable
                key={opt.value}
                style={[
                  styles.optionChip,
                  {
                    backgroundColor: messenger === opt.value ? colors.primary : colors.muted,
                    borderColor: messenger === opt.value ? colors.primary : colors.border,
                  },
                ]}
                onPress={() => setMessenger(opt.value)}
              >
                <Text style={[styles.optionText, { color: messenger === opt.value ? "#fff" : colors.mutedForeground }]}>
                  {opt.label}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        <Pressable
          style={({ pressed }) => [
            styles.saveBtn,
            { backgroundColor: colors.primary, opacity: pressed || updateMutation.isPending ? 0.8 : 1 },
          ]}
          onPress={handleSave}
          disabled={updateMutation.isPending}
          testID="save-profile"
        >
          {updateMutation.isPending ? (
            <ActivityIndicator color="#fff" size="small" />
          ) : (
            <Text style={styles.saveBtnText}>Сохранить</Text>
          )}
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 20, gap: 16, paddingBottom: 40 },
  errorBanner: { borderRadius: 12, padding: 12, borderWidth: 1 },
  errorText: { fontSize: 13, fontWeight: "600" as const, textAlign: "center" as const },
  inputGroup: { gap: 6 },
  inputLabel: { fontSize: 14, fontWeight: "600" as const, marginLeft: 2 },
  textInput: { borderRadius: 12, borderWidth: 1, paddingHorizontal: 14, height: 50, fontSize: 15 },
  birthRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  birthInput: { width: 60, borderRadius: 12, borderWidth: 1, paddingHorizontal: 12, height: 44, fontSize: 15, textAlign: "center" as const },
  monthScroll: { flex: 1, maxHeight: 44 },
  monthScrollContent: { gap: 6, alignItems: "center" },
  monthChip: { paddingHorizontal: 10, paddingVertical: 10, borderRadius: 10, borderWidth: 1 },
  monthChipText: { fontSize: 13, fontWeight: "600" as const },
  optionsRow: { flexDirection: "row", gap: 8, flexWrap: "wrap" },
  optionChip: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 12, borderWidth: 1 },
  optionText: { fontSize: 14, fontWeight: "600" as const },
  saveBtn: { height: 52, borderRadius: 14, alignItems: "center", justifyContent: "center", marginTop: 8 },
  saveBtnText: { color: "#fff", fontSize: 16, fontWeight: "800" as const },
});
