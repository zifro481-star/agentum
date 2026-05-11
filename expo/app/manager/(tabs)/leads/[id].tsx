import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  ActivityIndicator,
  RefreshControl,
  TextInput,
  Linking,
  Alert,
} from "react-native";
import { useLocalSearchParams, useRouter, Stack } from "expo-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Phone,
  Mail,
  MapPin,
  Clock,
  MessageSquare,
  User as UserIcon,
  Check,
} from "lucide-react-native";
import { useTheme } from "@/hooks/useTheme";
import { leadsApi } from "@/services/api";
import type { LeadEvent, LeadStatus } from "@/types";

const STATUS_MAP: Record<LeadStatus, { label: string; color: string }> = {
  new: { label: "Новый", color: "#3b82f6" },
  contacted: { label: "Контакт", color: "#8b5cf6" },
  qualified: { label: "Квалифицирован", color: "#06b6d4" },
  proposal: { label: "Предложение", color: "#f59e0b" },
  negotiation: { label: "Переговоры", color: "#f97316" },
  won: { label: "Выигран", color: "#22c55e" },
  lost: { label: "Потерян", color: "#ef4444" },
};

const STATUS_ORDER: LeadStatus[] = [
  "new",
  "contacted",
  "qualified",
  "proposal",
  "negotiation",
  "won",
  "lost",
];

const EVENT_TYPE_LABELS: Record<string, string> = {
  lead_created: "Лид создан",
  created: "Лид создан",
  ownership_assigned: "Назначен исполнитель",
  assigned: "Назначен менеджер",
  status_changed: "Изменён статус",
  contacted: "Установлен контакт",
  qualified: "Квалифицирован",
  proposal: "Отправлено предложение",
  negotiation: "Переговоры",
  won: "Договор заключён",
  lost: "Лид потерян",
  comment_added: "Добавлен комментарий",
  duplicate_detected: "Обнаружен возможный дубликат",
  note: "Заметка",
};

function formatDateTime(dateStr: string): string {
  try {
    return new Date(dateStr).toLocaleDateString("ru-RU", {
      day: "numeric",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return dateStr;
  }
}

function formatDate(dateStr: string): string {
  try {
    return new Date(dateStr).toLocaleDateString("ru-RU", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  } catch {
    return dateStr;
  }
}

function formatEventDescription(event: LeadEvent): string {
  const type = event.type || "";
  const raw = (event.description || "").trim();
  const label = EVENT_TYPE_LABELS[type];
  if (type === "ownership_assigned" && /Owner:/i.test(raw)) return "Назначен исполнитель";
  if (type === "duplicate_detected") {
    if (/email/i.test(raw)) return "Совпадение по email";
    if (/phone|телефон/i.test(raw)) return "Совпадение по телефону";
    return "Обнаружен дубликат";
  }
  if (/^[0-9a-f]{8}-[0-9a-f]{4}/i.test(raw)) return label ?? "Событие";
  if (label && !raw) return label;
  if (label && raw) return `${label}: ${raw}`;
  return raw || "Событие";
}

export default function ManagerLeadDetailScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [comment, setComment] = useState("");
  const [showStatusPicker, setShowStatusPicker] = useState(false);

  const { data: lead, isLoading, refetch, isRefetching } = useQuery({
    queryKey: ["manager-lead", id],
    queryFn: () => leadsApi.get(id!),
    enabled: !!id,
  });

  const { data: events = [] } = useQuery({
    queryKey: ["manager-lead-events", id],
    queryFn: () => leadsApi.events(id!),
    enabled: !!id,
  });

  const updateMutation = useMutation({
    mutationFn: (data: { status: LeadStatus; comment?: string }) =>
      leadsApi.updateStatus(id!, { status: data.status, comment: data.comment }),
    onSuccess: (updated, vars) => {
      void queryClient.invalidateQueries({ queryKey: ["manager-lead", id] });
      void queryClient.invalidateQueries({ queryKey: ["manager-lead-events", id] });
      void queryClient.invalidateQueries({ queryKey: ["manager-leads"] });
      void queryClient.invalidateQueries({ queryKey: ["manager-analytics"] });
      setComment("");
      setShowStatusPicker(false);
      if (vars.status === "won") {
        Alert.alert("Договор заключён", "Выплата партнёру будет создана автоматически.");
      } else {
        Alert.alert("Статус обновлён", `Новый статус: ${STATUS_MAP[updated.status]?.label ?? updated.status}`);
      }
    },
    onError: (err: Error) => {
      Alert.alert("Ошибка", err.message);
    },
  });

  if (isLoading) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        <Stack.Screen options={{ title: "Лид" }} />
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (!lead) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        <Stack.Screen options={{ title: "Лид" }} />
        <Text style={[styles.errorText, { color: colors.mutedForeground }]}>Лид не найден</Text>
      </View>
    );
  }

  const currentStatus = STATUS_MAP[lead.status] ?? { label: lead.status, color: colors.mutedForeground };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => void refetch()} />}
      showsVerticalScrollIndicator={false}
    >
      <Stack.Screen options={{ title: lead.fullName }} />

      <View style={[styles.headerCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={styles.headerTop}>
          <View style={[styles.avatar, { backgroundColor: colors.primary + "20" }]}>
            <UserIcon size={24} color={colors.primary} />
          </View>
          <View style={styles.headerInfo}>
            <Text style={[styles.name, { color: colors.foreground }]}>{lead.fullName}</Text>
            <View style={[styles.statusBadge, { backgroundColor: currentStatus.color + "20" }]}>
              <Text style={[styles.statusText, { color: currentStatus.color }]}>{currentStatus.label}</Text>
            </View>
          </View>
        </View>
      </View>

      <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Действия</Text>
        <Pressable
          style={({ pressed }) => [
            styles.statusToggle,
            { backgroundColor: colors.primary, opacity: pressed ? 0.8 : 1 },
          ]}
          onPress={() => setShowStatusPicker((v) => !v)}
        >
          <Text style={styles.statusToggleText}>
            {showStatusPicker ? "Скрыть смену статуса" : "Сменить статус"}
          </Text>
        </Pressable>

        {showStatusPicker && (
          <View style={styles.pickerWrap}>
            <TextInput
              style={[
                styles.commentInput,
                {
                  backgroundColor: colors.inputBackground,
                  borderColor: colors.inputBorder,
                  color: colors.foreground,
                },
              ]}
              placeholder="Комментарий (опционально)"
              placeholderTextColor={colors.mutedForeground}
              value={comment}
              onChangeText={setComment}
              multiline
            />
            <View style={styles.statusGrid}>
              {STATUS_ORDER.map((s) => {
                const meta = STATUS_MAP[s];
                const isCurrent = lead.status === s;
                return (
                  <Pressable
                    key={s}
                    disabled={isCurrent || updateMutation.isPending}
                    style={({ pressed }) => [
                      styles.statusOption,
                      {
                        backgroundColor: isCurrent ? meta.color + "30" : meta.color + "15",
                        borderColor: meta.color + (isCurrent ? "80" : "40"),
                        opacity: isCurrent ? 0.5 : pressed ? 0.7 : 1,
                      },
                    ]}
                    onPress={() => updateMutation.mutate({ status: s, comment: comment.trim() || undefined })}
                  >
                    {isCurrent && <Check size={12} color={meta.color} />}
                    <Text style={[styles.statusOptionText, { color: meta.color }]}>{meta.label}</Text>
                  </Pressable>
                );
              })}
            </View>
            {updateMutation.isPending && (
              <View style={styles.loadingRow}>
                <ActivityIndicator size="small" color={colors.primary} />
                <Text style={[styles.loadingText, { color: colors.mutedForeground }]}>Сохранение…</Text>
              </View>
            )}
          </View>
        )}
      </View>

      <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Контакты</Text>
        <Pressable
          style={({ pressed }) => [styles.infoRow, { opacity: pressed ? 0.6 : 1 }]}
          onPress={() => void Linking.openURL(`tel:${lead.phone}`)}
        >
          <Phone size={16} color={colors.primary} />
          <Text style={[styles.infoValue, { color: colors.primary }]}>{lead.phone}</Text>
        </Pressable>
        {lead.email ? (
          <Pressable
            style={({ pressed }) => [styles.infoRow, { opacity: pressed ? 0.6 : 1 }]}
            onPress={() => void Linking.openURL(`mailto:${lead.email}`)}
          >
            <Mail size={16} color={colors.primary} />
            <Text style={[styles.infoValue, { color: colors.primary }]}>{lead.email}</Text>
          </Pressable>
        ) : null}
        {lead.city ? (
          <View style={styles.infoRow}>
            <MapPin size={16} color={colors.mutedForeground} />
            <Text style={[styles.infoValue, { color: colors.foreground }]}>{lead.city}</Text>
          </View>
        ) : null}
        <View style={styles.infoRow}>
          <Clock size={16} color={colors.mutedForeground} />
          <Text style={[styles.infoValue, { color: colors.foreground }]}>{formatDate(lead.createdAt)}</Text>
        </View>
        {lead.agentName ? (
          <Pressable
            style={({ pressed }) => [styles.infoRow, { opacity: pressed ? 0.6 : 1 }]}
            onPress={() => lead.assignedAgentId && router.push(`/manager/agents/${lead.assignedAgentId}` as never)}
          >
            <UserIcon size={16} color={colors.primary} />
            <Text style={[styles.infoValue, { color: colors.primary }]}>Партнёр: {lead.agentName}</Text>
          </Pressable>
        ) : null}
      </View>

      {lead.comment ? (
        <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Комментарий партнёра</Text>
          <View style={styles.commentRow}>
            <MessageSquare size={16} color={colors.mutedForeground} />
            <Text style={[styles.commentBody, { color: colors.foreground }]}>{lead.comment}</Text>
          </View>
        </View>
      ) : null}

      {events.length > 0 && (
        <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>История событий</Text>
          <View style={styles.timeline}>
            {events.map((event, idx) => (
              <View key={event.id} style={styles.timelineItem}>
                <View style={styles.timelineDotCol}>
                  <View style={[styles.timelineDot, { backgroundColor: colors.primary }]} />
                  {idx < events.length - 1 && <View style={[styles.timelineLine, { backgroundColor: colors.border }]} />}
                </View>
                <View style={styles.timelineMain}>
                  <Text style={[styles.timelineDesc, { color: colors.foreground }]}>
                    {formatEventDescription(event)}
                  </Text>
                  <Text style={[styles.timelineDate, { color: colors.mutedForeground }]}>
                    {formatDateTime(event.createdAt)}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        </View>
      )}

      <View style={{ height: 32 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 16 },
  centered: { flex: 1, alignItems: "center", justifyContent: "center" },
  errorText: { fontSize: 16 },
  headerCard: { borderRadius: 16, padding: 18, borderWidth: 1, marginBottom: 12 },
  headerTop: { flexDirection: "row", alignItems: "center", gap: 14 },
  avatar: { width: 52, height: 52, borderRadius: 26, alignItems: "center", justifyContent: "center" },
  headerInfo: { flex: 1 },
  name: { fontSize: 20, fontWeight: "800" as const, marginBottom: 6 },
  statusBadge: { paddingHorizontal: 12, paddingVertical: 5, borderRadius: 12, alignSelf: "flex-start" },
  statusText: { fontSize: 13, fontWeight: "700" as const },
  section: { borderRadius: 14, padding: 16, borderWidth: 1, marginBottom: 12 },
  sectionTitle: { fontSize: 15, fontWeight: "700" as const, marginBottom: 12 },
  statusToggle: { paddingVertical: 12, borderRadius: 12, alignItems: "center" },
  statusToggleText: { color: "#fff", fontSize: 14, fontWeight: "700" as const },
  pickerWrap: { marginTop: 12, gap: 10 },
  commentInput: {
    minHeight: 60,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 13,
    textAlignVertical: "top" as const,
  },
  statusGrid: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  statusOption: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  statusOptionText: { fontSize: 12, fontWeight: "700" as const },
  loadingRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  loadingText: { fontSize: 12 },
  infoRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 8 },
  infoValue: { fontSize: 14, flex: 1 },
  commentRow: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  commentBody: { fontSize: 14, lineHeight: 20, flex: 1 },
  timeline: { gap: 0 },
  timelineItem: { flexDirection: "row", minHeight: 50 },
  timelineDotCol: { width: 24, alignItems: "center" },
  timelineDot: { width: 10, height: 10, borderRadius: 5, marginTop: 4 },
  timelineLine: { width: 2, flex: 1, marginTop: 4, marginBottom: 4 },
  timelineMain: { flex: 1, paddingLeft: 10, paddingBottom: 16 },
  timelineDesc: { fontSize: 14, lineHeight: 20, marginBottom: 4 },
  timelineDate: { fontSize: 12 },
});
