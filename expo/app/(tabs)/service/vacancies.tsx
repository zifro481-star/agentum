import React, { useCallback, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  ActivityIndicator,
  RefreshControl,
  TextInput,
  Alert,
} from "react-native";
import { Stack } from "expo-router";
import { useQuery, useMutation } from "@tanstack/react-query";
import {
  Briefcase,
  MapPin,
  CheckCircle,
  ChevronDown,
  ChevronUp,
  X,
} from "lucide-react-native";
import { useTheme } from "@/hooks/useTheme";
import { useAuth } from "@/contexts/AuthContext";
import { vacanciesApi } from "@/services/api";
import type { Vacancy } from "@/types";

function formatSalary(from: number | null, to: number | null): string | null {
  if (!from && !to) return null;
  const fmt = (n: number) =>
    new Intl.NumberFormat("ru-RU").format(n);
  if (from && to) return `от ${fmt(from)} до ${fmt(to)} ₽`;
  if (from) return `от ${fmt(from)} ₽`;
  return `до ${fmt(to!)} ₽`;
}

export default function VacanciesScreen() {
  const { colors } = useTheme();
  const { user } = useAuth();

  const { data: vacancies = [], isLoading, refetch, isRefetching } = useQuery({
    queryKey: ["vacancies"],
    queryFn: vacanciesApi.list,
  });

  const activeVacancies = vacancies.filter((v) => v.isActive);

  const [applyingId, setApplyingId] = useState<string | null>(null);
  const [appliedIds, setAppliedIds] = useState<Set<string>>(new Set());
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());
  const [formName, setFormName] = useState(user?.fullName ?? "");
  const [formPhone, setFormPhone] = useState(user?.phone ?? "");
  const [formMessage, setFormMessage] = useState("");

  const applyMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: { fullName: string; phone: string; message: string } }) =>
      vacanciesApi.apply(id, data),
    onSuccess: (_data, variables) => {
      setAppliedIds((prev) => new Set(prev).add(variables.id));
      setApplyingId(null);
      setFormMessage("");
      Alert.alert("Успешно", "Заявка отправлена! Мы свяжемся с вами.");
    },
    onError: (error: Error & { statusCode?: number }) => {
      if (error.statusCode === 409) {
        setAppliedIds((prev) => new Set(prev).add(applyingId!));
        setApplyingId(null);
        Alert.alert("Внимание", "Вы уже откликнулись на эту вакансию.");
      } else {
        Alert.alert("Ошибка", error.message || "Не удалось отправить заявку");
      }
    },
  });

  const toggleExpand = useCallback((id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }, []);

  const openApplyForm = useCallback((id: string) => {
    setApplyingId(id);
    setFormName(user?.fullName ?? "");
    setFormPhone(user?.phone ?? "");
    setFormMessage("");
  }, [user]);

  const handleSubmitApply = useCallback(() => {
    if (!applyingId) return;
    const trimName = formName.trim();
    const trimPhone = formPhone.trim();
    if (!trimName) { Alert.alert("Ошибка", "Введите ФИО"); return; }
    if (!trimPhone) { Alert.alert("Ошибка", "Введите телефон"); return; }
    applyMutation.mutate({
      id: applyingId,
      data: { fullName: trimName, phone: trimPhone, message: formMessage.trim() },
    });
  }, [applyingId, formName, formPhone, formMessage, applyMutation]);

  const renderVacancy = useCallback(
    ({ item }: { item: Vacancy }) => {
      const salary = formatSalary(item.salaryFrom, item.salaryTo);
      const isExpanded = expandedIds.has(item.id);
      const isApplied = appliedIds.has(item.id);
      const isApplyOpen = applyingId === item.id;

      return (
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Pressable onPress={() => toggleExpand(item.id)}>
            <View style={styles.cardHeader}>
              <View style={[styles.iconWrap, { backgroundColor: "#8b5cf615" }]}>
                <Briefcase size={20} color="#8b5cf6" />
              </View>
              <View style={styles.cardHeaderInfo}>
                <Text style={[styles.cardTitle, { color: colors.foreground }]}>{item.title}</Text>
                <View style={styles.badges}>
                  {salary && (
                    <View style={[styles.badge, { backgroundColor: "#22c55e20" }]}>
                      <Text style={[styles.badgeText, { color: "#22c55e" }]}>{salary}</Text>
                    </View>
                  )}
                  {item.isRemote && (
                    <View style={[styles.badge, { backgroundColor: "#3b82f620" }]}>
                      <MapPin size={11} color="#3b82f6" />
                      <Text style={[styles.badgeText, { color: "#3b82f6" }]}>Удалённо</Text>
                    </View>
                  )}
                </View>
              </View>
              {isExpanded ? (
                <ChevronUp size={18} color={colors.mutedForeground} />
              ) : (
                <ChevronDown size={18} color={colors.mutedForeground} />
              )}
            </View>
          </Pressable>

          {isExpanded && (
            <View style={styles.cardBody}>
              <Text style={[styles.descText, { color: colors.foreground }]}>
                {item.description}
              </Text>

              {item.requirements ? (
                <View style={styles.section}>
                  <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Требования</Text>
                  <Text style={[styles.sectionText, { color: colors.mutedForeground }]}>
                    {item.requirements}
                  </Text>
                </View>
              ) : null}

              {item.conditions ? (
                <View style={styles.section}>
                  <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Условия</Text>
                  <Text style={[styles.sectionText, { color: colors.mutedForeground }]}>
                    {item.conditions}
                  </Text>
                </View>
              ) : null}

              {isApplied ? (
                <View style={[styles.appliedBanner, { backgroundColor: "#22c55e15" }]}>
                  <CheckCircle size={18} color="#22c55e" />
                  <Text style={[styles.appliedText, { color: "#22c55e" }]}>
                    Вы откликнулись на эту вакансию
                  </Text>
                </View>
              ) : isApplyOpen ? (
                <View style={[styles.applyForm, { borderColor: colors.border }]}>
                  <Text style={[styles.formLabel, { color: colors.foreground }]}>ФИО</Text>
                  <TextInput
                    style={[styles.formInput, { backgroundColor: colors.inputBackground, borderColor: colors.inputBorder, color: colors.foreground }]}
                    value={formName}
                    onChangeText={setFormName}
                    placeholder="Ваше ФИО"
                    placeholderTextColor={colors.mutedForeground}
                  />
                  <Text style={[styles.formLabel, { color: colors.foreground }]}>Телефон</Text>
                  <TextInput
                    style={[styles.formInput, { backgroundColor: colors.inputBackground, borderColor: colors.inputBorder, color: colors.foreground }]}
                    value={formPhone}
                    onChangeText={setFormPhone}
                    placeholder="+7 (___) ___-__-__"
                    placeholderTextColor={colors.mutedForeground}
                    keyboardType="phone-pad"
                  />
                  <Text style={[styles.formLabel, { color: colors.foreground }]}>Сопроводительное сообщение</Text>
                  <TextInput
                    style={[styles.formInput, styles.formTextArea, { backgroundColor: colors.inputBackground, borderColor: colors.inputBorder, color: colors.foreground }]}
                    value={formMessage}
                    onChangeText={setFormMessage}
                    placeholder="Расскажите о себе..."
                    placeholderTextColor={colors.mutedForeground}
                    multiline
                    numberOfLines={4}
                    textAlignVertical="top"
                  />
                  <View style={styles.formButtons}>
                    <Pressable
                      style={({ pressed }) => [styles.formBtn, { backgroundColor: colors.primary, opacity: pressed ? 0.7 : 1 }]}
                      onPress={handleSubmitApply}
                      disabled={applyMutation.isPending}
                    >
                      {applyMutation.isPending ? (
                        <ActivityIndicator size="small" color="#fff" />
                      ) : (
                        <Text style={styles.formBtnText}>Отправить</Text>
                      )}
                    </Pressable>
                    <Pressable
                      style={({ pressed }) => [styles.formBtn, styles.formBtnCancel, { backgroundColor: colors.muted, opacity: pressed ? 0.7 : 1 }]}
                      onPress={() => setApplyingId(null)}
                    >
                      <Text style={[styles.formBtnCancelText, { color: colors.foreground }]}>Отмена</Text>
                    </Pressable>
                  </View>
                </View>
              ) : (
                <Pressable
                  style={({ pressed }) => [styles.applyBtn, { backgroundColor: colors.primary, opacity: pressed ? 0.7 : 1 }]}
                  onPress={() => openApplyForm(item.id)}
                >
                  <Text style={styles.applyBtnText}>Откликнуться</Text>
                </Pressable>
              )}
            </View>
          )}
        </View>
      );
    },
    [colors, expandedIds, appliedIds, applyingId, formName, formPhone, formMessage, toggleExpand, openApplyForm, handleSubmitApply, applyMutation]
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Stack.Screen options={{ title: "Вакансии" }} />
      {isLoading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <FlatList
          data={activeVacancies}
          keyExtractor={(item) => item.id}
          renderItem={renderVacancy}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => void refetch()} />}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <View style={[styles.emptyIcon, { backgroundColor: "#8b5cf615" }]}>
                <Briefcase size={32} color="#8b5cf6" />
              </View>
              <Text style={[styles.emptyTitle, { color: colors.foreground }]}>Нет вакансий</Text>
              <Text style={[styles.emptyDesc, { color: colors.mutedForeground }]}>
                Здесь появятся актуальные вакансии компании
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
  listContent: { padding: 16, gap: 10 },
  card: { borderRadius: 14, borderWidth: 1, overflow: "hidden" },
  cardHeader: { flexDirection: "row", alignItems: "center", padding: 16, gap: 12 },
  iconWrap: { width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  cardHeaderInfo: { flex: 1 },
  cardTitle: { fontSize: 15, fontWeight: "700" as const, marginBottom: 6 },
  badges: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  badge: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  badgeText: { fontSize: 11, fontWeight: "600" as const },
  cardBody: { paddingHorizontal: 16, paddingBottom: 16, gap: 12 },
  descText: { fontSize: 14, lineHeight: 20 },
  section: { gap: 4 },
  sectionTitle: { fontSize: 14, fontWeight: "700" as const },
  sectionText: { fontSize: 13, lineHeight: 19 },
  applyBtn: { height: 44, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  applyBtnText: { color: "#fff", fontSize: 15, fontWeight: "700" as const },
  appliedBanner: { flexDirection: "row", alignItems: "center", gap: 10, padding: 14, borderRadius: 12 },
  appliedText: { fontSize: 14, fontWeight: "600" as const },
  applyForm: { borderTopWidth: 1, paddingTop: 14, gap: 8 },
  formLabel: { fontSize: 13, fontWeight: "600" as const },
  formInput: { borderRadius: 10, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 10, fontSize: 14 },
  formTextArea: { minHeight: 80 },
  formButtons: { flexDirection: "row", gap: 10, marginTop: 4 },
  formBtn: { flex: 1, height: 44, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  formBtnText: { color: "#fff", fontSize: 15, fontWeight: "700" as const },
  formBtnCancel: {},
  formBtnCancelText: { fontSize: 15, fontWeight: "600" as const },
  emptyState: { alignItems: "center", paddingTop: 80, paddingHorizontal: 40 },
  emptyIcon: { width: 64, height: 64, borderRadius: 20, alignItems: "center", justifyContent: "center", marginBottom: 16 },
  emptyTitle: { fontSize: 18, fontWeight: "700" as const, marginBottom: 8 },
  emptyDesc: { fontSize: 14, textAlign: "center" as const, lineHeight: 20 },
});
