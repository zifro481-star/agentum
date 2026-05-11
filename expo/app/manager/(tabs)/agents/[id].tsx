import React from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  ActivityIndicator,
  RefreshControl,
  Linking,
} from "react-native";
import { useLocalSearchParams, useRouter, Stack } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import {
  Phone,
  Mail,
  MapPin,
  Briefcase,
  Award,
  Activity,
  Clock,
  Star,
  Hash,
  User as UserIcon,
} from "lucide-react-native";
import { useTheme } from "@/hooks/useTheme";
import { agentsApi, leadsApi } from "@/services/api";
import type { Lead } from "@/types";

const TIER_LABELS: Record<string, string> = {
  base: "Базовый",
  silver: "Серебряный",
  gold: "Золотой",
};

const TIER_COLORS: Record<string, string> = {
  base: "#71717a",
  silver: "#a1a1aa",
  gold: "#f59e0b",
};

const LIFECYCLE_LABELS: Record<string, string> = {
  registered: "Зарегистрирован",
  learning: "Обучается",
  activated: "Активирован",
  active: "Активный",
  sleeping: "Спящий",
  inactive: "Неактивный",
  blocked: "Заблокирован",
};

const STATUS_MAP: Record<string, { label: string; color: string }> = {
  new: { label: "Новый", color: "#3b82f6" },
  contacted: { label: "Контакт", color: "#8b5cf6" },
  qualified: { label: "Квалиф.", color: "#06b6d4" },
  proposal: { label: "Предложение", color: "#f59e0b" },
  negotiation: { label: "Переговоры", color: "#f97316" },
  won: { label: "Выигран", color: "#22c55e" },
  lost: { label: "Потерян", color: "#ef4444" },
};

function formatCurrency(amount: number | string): string {
  const n = typeof amount === "string" ? parseFloat(amount) : amount;
  if (Number.isNaN(n)) return "0 ₽";
  return new Intl.NumberFormat("ru-RU", { style: "currency", currency: "RUB", maximumFractionDigits: 0 }).format(n);
}

function formatDate(dateStr: string | null): string {
  if (!dateStr) return "—";
  try {
    return new Date(dateStr).toLocaleDateString("ru-RU", { day: "numeric", month: "long", year: "numeric" });
  } catch {
    return dateStr;
  }
}

export default function ManagerAgentDetailScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();

  const { data: agent, isLoading, refetch, isRefetching } = useQuery({
    queryKey: ["manager-agent", id],
    queryFn: () => agentsApi.get(id!),
    enabled: !!id,
  });

  const { data: allLeads = [] } = useQuery({
    queryKey: ["manager-leads"],
    queryFn: leadsApi.list,
  });

  const agentLeads: Lead[] = allLeads.filter((l) => l.assignedAgentId === id);

  if (isLoading) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        <Stack.Screen options={{ title: "Партнёр" }} />
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (!agent) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        <Stack.Screen options={{ title: "Партнёр" }} />
        <Text style={[styles.errorText, { color: colors.mutedForeground }]}>Партнёр не найден</Text>
      </View>
    );
  }

  const tierColor = TIER_COLORS[agent.tier] ?? "#71717a";

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => void refetch()} />}
      showsVerticalScrollIndicator={false}
    >
      <Stack.Screen options={{ title: agent.fullName || "Партнёр" }} />

      <View style={[styles.headerCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={[styles.avatar, { backgroundColor: tierColor + "20" }]}>
          <UserIcon size={28} color={tierColor} />
        </View>
        <Text style={[styles.name, { color: colors.foreground }]}>{agent.fullName || "—"}</Text>
        <Text style={[styles.partnerNumber, { color: colors.mutedForeground }]}>
          Партнёр № {agent.partnerNumber}
        </Text>
        <View style={styles.badgesRow}>
          <View style={[styles.badge, { backgroundColor: tierColor + "20" }]}>
            <Award size={12} color={tierColor} />
            <Text style={[styles.badgeText, { color: tierColor }]}>{TIER_LABELS[agent.tier]}</Text>
          </View>
          <View style={[styles.badge, { backgroundColor: "#f59e0b20" }]}>
            <Star size={12} color="#f59e0b" />
            <Text style={[styles.badgeText, { color: "#f59e0b" }]}>{agent.rating}</Text>
          </View>
        </View>
      </View>

      <View style={[styles.statsGrid]}>
        <View style={[styles.statCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.statValue, { color: colors.foreground }]}>{agent.activeLeads}</Text>
          <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>Активные лиды</Text>
        </View>
        <View style={[styles.statCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.statValue, { color: colors.foreground }]}>{agent.totalLeads}</Text>
          <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>Всего лидов</Text>
        </View>
        <View style={[styles.statCard, { backgroundColor: colors.card, borderColor: colors.border, flexBasis: "100%" as unknown as number }]}>
          <Text style={[styles.statValue, { color: colors.success }]}>{formatCurrency(agent.totalRevenue)}</Text>
          <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>Доход партнёра</Text>
        </View>
      </View>

      <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Контакты</Text>
        {agent.phone ? (
          <Pressable
            style={({ pressed }) => [styles.infoRow, { opacity: pressed ? 0.6 : 1 }]}
            onPress={() => void Linking.openURL(`tel:${agent.phone}`)}
          >
            <Phone size={16} color={colors.primary} />
            <Text style={[styles.infoValue, { color: colors.primary }]}>{agent.phone}</Text>
          </Pressable>
        ) : null}
        <Pressable
          style={({ pressed }) => [styles.infoRow, { opacity: pressed ? 0.6 : 1 }]}
          onPress={() => void Linking.openURL(`mailto:${agent.email}`)}
        >
          <Mail size={16} color={colors.primary} />
          <Text style={[styles.infoValue, { color: colors.primary }]}>{agent.email}</Text>
        </Pressable>
        {agent.city ? (
          <View style={styles.infoRow}>
            <MapPin size={16} color={colors.mutedForeground} />
            <Text style={[styles.infoValue, { color: colors.foreground }]}>{agent.city}</Text>
          </View>
        ) : null}
        {agent.specialization ? (
          <View style={styles.infoRow}>
            <Briefcase size={16} color={colors.mutedForeground} />
            <Text style={[styles.infoValue, { color: colors.foreground }]}>{agent.specialization}</Text>
          </View>
        ) : null}
        <View style={styles.infoRow}>
          <Hash size={16} color={colors.mutedForeground} />
          <Text style={[styles.infoValue, { color: colors.foreground }]}>Реф-код: {agent.refCode}</Text>
        </View>
      </View>

      <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Статус</Text>
        <View style={styles.infoRow}>
          <Activity size={16} color={colors.mutedForeground} />
          <Text style={[styles.infoValue, { color: colors.foreground }]}>
            {LIFECYCLE_LABELS[agent.lifecycle] ?? agent.lifecycle}
          </Text>
        </View>
        <View style={styles.infoRow}>
          <Clock size={16} color={colors.mutedForeground} />
          <Text style={[styles.infoValue, { color: colors.foreground }]}>
            Последняя активность: {formatDate(agent.lastActivityAt)}
          </Text>
        </View>
        <View style={styles.infoRow}>
          <Clock size={16} color={colors.mutedForeground} />
          <Text style={[styles.infoValue, { color: colors.foreground }]}>
            Зарегистрирован: {formatDate(agent.createdAt)}
          </Text>
        </View>
      </View>

      {agentLeads.length > 0 && (
        <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Лиды партнёра</Text>
          <View style={styles.leadsList}>
            {agentLeads.map((lead) => {
              const status = STATUS_MAP[lead.status] ?? { label: lead.status, color: colors.mutedForeground };
              return (
                <Pressable
                  key={lead.id}
                  style={({ pressed }) => [
                    styles.leadRow,
                    { borderTopColor: colors.border, opacity: pressed ? 0.7 : 1 },
                  ]}
                  onPress={() => router.push(`/manager/leads/${lead.id}` as never)}
                >
                  <View style={styles.leadMain}>
                    <Text style={[styles.leadName, { color: colors.foreground }]} numberOfLines={1}>
                      {lead.fullName}
                    </Text>
                    <Text style={[styles.leadPhone, { color: colors.mutedForeground }]}>{lead.phone}</Text>
                  </View>
                  <View style={[styles.statusBadge, { backgroundColor: status.color + "20" }]}>
                    <Text style={[styles.statusText, { color: status.color }]}>{status.label}</Text>
                  </View>
                </Pressable>
              );
            })}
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
  headerCard: { borderRadius: 16, padding: 20, borderWidth: 1, marginBottom: 12, alignItems: "center" },
  avatar: { width: 64, height: 64, borderRadius: 32, alignItems: "center", justifyContent: "center", marginBottom: 10 },
  name: { fontSize: 20, fontWeight: "800" as const },
  partnerNumber: { fontSize: 13, marginTop: 2, marginBottom: 12 },
  badgesRow: { flexDirection: "row", gap: 8 },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  badgeText: { fontSize: 11, fontWeight: "700" as const },
  statsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 12 },
  statCard: {
    flex: 1,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    minWidth: 140,
  },
  statValue: { fontSize: 18, fontWeight: "800" as const, marginBottom: 2 },
  statLabel: { fontSize: 11 },
  section: { borderRadius: 14, padding: 16, borderWidth: 1, marginBottom: 12 },
  sectionTitle: { fontSize: 15, fontWeight: "700" as const, marginBottom: 12 },
  infoRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 6 },
  infoValue: { fontSize: 14, flex: 1 },
  leadsList: { gap: 0 },
  leadRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  leadMain: { flex: 1 },
  leadName: { fontSize: 14, fontWeight: "600" as const, marginBottom: 2 },
  leadPhone: { fontSize: 12 },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 },
  statusText: { fontSize: 11, fontWeight: "700" as const },
});
