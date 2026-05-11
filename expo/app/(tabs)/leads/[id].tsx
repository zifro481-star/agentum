import React from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import { useLocalSearchParams, Stack } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import {
  Phone,
  Mail,
  MapPin,
  Clock,
  User,
  MessageSquare,
} from "lucide-react-native";
import { useTheme } from "@/hooks/useTheme";
import { leadsApi } from "@/services/api";
import type { LeadEvent } from "@/types";

const STATUS_MAP: Record<string, { label: string; color: string }> = {
  new: { label: "Новый", color: "#3b82f6" },
  contacted: { label: "Контакт", color: "#8b5cf6" },
  qualified: { label: "Квалифицирован", color: "#06b6d4" },
  proposal: { label: "Предложение", color: "#f59e0b" },
  negotiation: { label: "Переговоры", color: "#f97316" },
  won: { label: "Выигран", color: "#22c55e" },
  lost: { label: "Потерян", color: "#ef4444" },
};

function formatDateTime(dateStr: string): string {
  try {
    const d = new Date(dateStr);
    return d.toLocaleDateString("ru-RU", {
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

function formatEventDescription(event: LeadEvent): string {
  const type = event.type || "";
  const raw = (event.description || "").trim();

  const label = EVENT_TYPE_LABELS[type];

  if (type === "ownership_assigned" && /Owner:/i.test(raw)) {
    return "Назначен исполнитель";
  }
  if (type === "duplicate_detected") {
    if (/email/i.test(raw)) return "Совпадение с другим лидом по email";
    if (/phone|телефон/i.test(raw)) return "Совпадение с другим лидом по телефону";
    return "Обнаружен возможный дубликат";
  }
  if (/^[0-9a-f]{8}-[0-9a-f]{4}/i.test(raw)) {
    return label ?? "Событие";
  }

  if (label && !raw) return label;
  if (label && raw) return raw.length > 0 ? `${label}: ${raw}` : label;
  return raw || "Событие";
}

export default function LeadDetailScreen() {
  const { colors } = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();

  const { data: lead, isLoading, refetch, isRefetching } = useQuery({
    queryKey: ["lead", id],
    queryFn: () => leadsApi.get(id!),
    enabled: !!id,
  });

  const { data: events = [] } = useQuery({
    queryKey: ["lead-events", id],
    queryFn: () => leadsApi.events(id!),
    enabled: !!id,
  });

  const status = lead ? (STATUS_MAP[lead.status] ?? { label: lead.status, color: colors.mutedForeground }) : null;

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
        <Text style={[styles.errorMsg, { color: colors.mutedForeground }]}>Лид не найден</Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => void refetch()} />}
    >
      <Stack.Screen options={{ title: lead.fullName }} />

      <View style={[styles.headerCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={styles.headerTop}>
          <View style={[styles.avatarCircle, { backgroundColor: colors.primary + "20" }]}>
            <User size={24} color={colors.primary} />
          </View>
          <View style={styles.headerInfo}>
            <Text style={[styles.headerName, { color: colors.foreground }]}>{lead.fullName}</Text>
            {status && (
              <View style={[styles.statusBadge, { backgroundColor: status.color + "20" }]}>
                <Text style={[styles.statusText, { color: status.color }]}>{status.label}</Text>
              </View>
            )}
          </View>
        </View>
      </View>

      <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Контакты</Text>
        <View style={styles.infoRows}>
          <View style={styles.infoRow}>
            <Phone size={16} color={colors.mutedForeground} />
            <Text style={[styles.infoValue, { color: colors.foreground }]}>{lead.phone}</Text>
          </View>
          {lead.email && (
            <View style={styles.infoRow}>
              <Mail size={16} color={colors.mutedForeground} />
              <Text style={[styles.infoValue, { color: colors.foreground }]}>{lead.email}</Text>
            </View>
          )}
          {lead.city && (
            <View style={styles.infoRow}>
              <MapPin size={16} color={colors.mutedForeground} />
              <Text style={[styles.infoValue, { color: colors.foreground }]}>{lead.city}</Text>
            </View>
          )}
          <View style={styles.infoRow}>
            <Clock size={16} color={colors.mutedForeground} />
            <Text style={[styles.infoValue, { color: colors.foreground }]}>{formatDate(lead.createdAt)}</Text>
          </View>
        </View>
      </View>

      {lead.comment && (
        <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Комментарий</Text>
          <View style={styles.commentRow}>
            <MessageSquare size={16} color={colors.mutedForeground} />
            <Text style={[styles.commentText, { color: colors.foreground }]}>{lead.comment}</Text>
          </View>
        </View>
      )}

      {lead.managerName && (
        <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Менеджер</Text>
          <Text style={[styles.managerNameText, { color: colors.foreground }]}>{lead.managerName}</Text>
        </View>
      )}

      {events.length > 0 && (
        <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>История событий</Text>
          <View style={styles.timeline}>
            {events.map((event: LeadEvent, idx: number) => (
              <View key={event.id} style={styles.timelineItem}>
                <View style={styles.timelineDotColumn}>
                  <View style={[styles.timelineDot, { backgroundColor: colors.primary }]} />
                  {idx < events.length - 1 && (
                    <View style={[styles.timelineLine, { backgroundColor: colors.border }]} />
                  )}
                </View>
                <View style={styles.timelineContent}>
                  <Text style={[styles.timelineDesc, { color: colors.foreground }]}>{formatEventDescription(event)}</Text>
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
  errorMsg: { fontSize: 16 },
  headerCard: { borderRadius: 16, padding: 18, borderWidth: 1, marginBottom: 12 },
  headerTop: { flexDirection: "row", alignItems: "center", gap: 14 },
  avatarCircle: { width: 52, height: 52, borderRadius: 26, alignItems: "center", justifyContent: "center" },
  headerInfo: { flex: 1 },
  headerName: { fontSize: 20, fontWeight: "800" as const, marginBottom: 6 },
  statusBadge: { paddingHorizontal: 12, paddingVertical: 5, borderRadius: 12, alignSelf: "flex-start" },
  statusText: { fontSize: 13, fontWeight: "700" as const },
  section: { borderRadius: 14, padding: 16, borderWidth: 1, marginBottom: 12 },
  sectionTitle: { fontSize: 15, fontWeight: "700" as const, marginBottom: 12 },
  infoRows: { gap: 12 },
  infoRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  infoValue: { fontSize: 14, flex: 1 },
  commentRow: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  commentText: { fontSize: 14, lineHeight: 20, flex: 1 },
  managerNameText: { fontSize: 15, fontWeight: "600" as const },
  timeline: { gap: 0 },
  timelineItem: { flexDirection: "row", minHeight: 50 },
  timelineDotColumn: { width: 24, alignItems: "center" },
  timelineDot: { width: 10, height: 10, borderRadius: 5, marginTop: 4 },
  timelineLine: { width: 2, flex: 1, marginTop: 4, marginBottom: 4 },
  timelineContent: { flex: 1, paddingLeft: 10, paddingBottom: 16 },
  timelineDesc: { fontSize: 14, lineHeight: 20, marginBottom: 4 },
  timelineDate: { fontSize: 12 },
});
