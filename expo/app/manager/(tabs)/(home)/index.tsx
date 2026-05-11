import React from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  RefreshControl,
  ActivityIndicator,
  Dimensions,
} from "react-native";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import {
  Users,
  Briefcase,
  TrendingUp,
  AlertTriangle,
  Award,
  ChevronRight,
  PieChart,
  Target,
} from "lucide-react-native";
import { useTheme } from "@/hooks/useTheme";
import { useAuth } from "@/contexts/AuthContext";
import { analyticsApi } from "@/services/api";
import type { LeadStatus } from "@/types";

const { width } = Dimensions.get("window");

const STATUS_LABEL: Record<LeadStatus, string> = {
  new: "Новые",
  contacted: "Контакт",
  qualified: "Квалиф.",
  proposal: "Предложение",
  negotiation: "Переговоры",
  won: "Выиграно",
  lost: "Потеряно",
};

const STATUS_COLOR: Record<LeadStatus, string> = {
  new: "#3b82f6",
  contacted: "#8b5cf6",
  qualified: "#06b6d4",
  proposal: "#f59e0b",
  negotiation: "#f97316",
  won: "#22c55e",
  lost: "#ef4444",
};

const SEGMENT_LABELS: Record<string, string> = {
  registered: "Зарегистрированы",
  learning: "Обучаются",
  activated: "Активированы",
  active: "Активные",
  sleeping: "Спящие",
  inactive: "Неактивные",
  blocked: "Заблокированы",
};

const SEGMENT_COLORS: Record<string, string> = {
  registered: "#3b82f6",
  learning: "#8b5cf6",
  activated: "#06b6d4",
  active: "#22c55e",
  sleeping: "#f59e0b",
  inactive: "#71717a",
  blocked: "#ef4444",
};

const TIER_LABELS: Record<string, string> = {
  base: "Базовый",
  silver: "Серебро",
  gold: "Золото",
};

const TIER_COLORS: Record<string, string> = {
  base: "#71717a",
  silver: "#a1a1aa",
  gold: "#f59e0b",
};

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("ru-RU", {
    style: "currency",
    currency: "RUB",
    maximumFractionDigits: 0,
  }).format(amount);
}

export default function ManagerHomeScreen() {
  const { colors } = useTheme();
  const { user } = useAuth();
  const router = useRouter();

  const { data: analytics, isLoading, refetch, isRefetching } = useQuery({
    queryKey: ["manager-analytics"],
    queryFn: analyticsApi.get,
    staleTime: 30000,
  });

  if (isLoading) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  const summary = analytics?.summary;
  const funnelStages = analytics?.funnel.stages;
  const conversionRate = analytics?.funnel.conversionRate ?? 0;
  const segments = analytics?.segments;
  const topAgents = analytics?.topAgents ?? [];

  const summaryCards = [
    { label: "Партнёры", value: summary?.totalAgents ?? 0, icon: Users, color: "#3b82f6" },
    { label: "Лиды в работе", value: summary?.activeLeads ?? 0, icon: Briefcase, color: "#8b5cf6" },
    { label: "Договоров (мес)", value: summary?.wonThisMonth ?? 0, icon: Award, color: "#22c55e" },
    { label: "Выручка (мес)", value: formatCurrency(summary?.revenueThisMonth ?? 0), icon: TrendingUp, color: "#f59e0b", isLong: true },
  ];

  const maxFunnel = funnelStages
    ? Math.max(1, ...Object.values(funnelStages).map((s) => s.count))
    : 1;

  const segmentEntries = segments ? (Object.entries(segments) as Array<[keyof typeof segments, number]>) : [];
  const segmentsTotal = segmentEntries.reduce((s, [, v]) => s + v, 0) || 1;

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => void refetch()} />}
      showsVerticalScrollIndicator={false}
    >
      <View style={[styles.welcomeCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Text style={[styles.welcomeGreeting, { color: colors.mutedForeground }]}>Менеджер</Text>
        <Text style={[styles.welcomeName, { color: colors.foreground }]} numberOfLines={1}>
          {user?.fullName ?? "—"}
        </Text>
        {user?.managerNumber != null && (
          <Text style={[styles.managerId, { color: colors.mutedForeground }]}>№ {user.managerNumber}</Text>
        )}
      </View>

      {summary && summary.openConflicts > 0 && (
        <View style={[styles.alertCard, { backgroundColor: colors.warning + "15", borderColor: colors.warning + "40" }]}>
          <AlertTriangle size={18} color={colors.warning} />
          <Text style={[styles.alertText, { color: colors.foreground }]}>
            {summary.openConflicts} конфликт{summary.openConflicts === 1 ? "" : summary.openConflicts < 5 ? "а" : "ов"} требует внимания
          </Text>
        </View>
      )}

      <View style={styles.summaryGrid}>
        {summaryCards.map((c, idx) => {
          const Icon = c.icon;
          return (
            <View
              key={idx}
              style={[
                styles.summaryCard,
                c.isLong ? { width: width - 32 } : null,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}
            >
              <View style={[styles.summaryIcon, { backgroundColor: c.color + "15" }]}>
                <Icon size={16} color={c.color} />
              </View>
              <Text style={[styles.summaryValue, { color: colors.foreground }]} numberOfLines={1}>
                {c.value}
              </Text>
              <Text style={[styles.summaryLabel, { color: colors.mutedForeground }]}>{c.label}</Text>
            </View>
          );
        })}
      </View>

      <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={styles.sectionHead}>
          <View style={styles.sectionHeadLeft}>
            <Target size={16} color={colors.primary} />
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Воронка лидов</Text>
          </View>
          <View style={[styles.convBadge, { backgroundColor: colors.success + "15" }]}>
            <Text style={[styles.convBadgeText, { color: colors.success }]}>{conversionRate}%</Text>
          </View>
        </View>
        <View style={styles.funnelList}>
          {(Object.keys(STATUS_LABEL) as LeadStatus[]).map((key) => {
            const stage = funnelStages?.[key];
            const count = stage?.count ?? 0;
            const pct = (count / maxFunnel) * 100;
            const color = STATUS_COLOR[key];
            return (
              <View key={key} style={styles.funnelRow}>
                <View style={styles.funnelLabelRow}>
                  <Text style={[styles.funnelLabel, { color: colors.foreground }]}>{STATUS_LABEL[key]}</Text>
                  <Text style={[styles.funnelCount, { color: colors.mutedForeground }]}>{count}</Text>
                </View>
                <View style={[styles.funnelBar, { backgroundColor: colors.muted }]}>
                  <View style={[styles.funnelBarFill, { backgroundColor: color, width: `${pct}%` }]} />
                </View>
              </View>
            );
          })}
        </View>
      </View>

      <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={styles.sectionHead}>
          <View style={styles.sectionHeadLeft}>
            <PieChart size={16} color={colors.primary} />
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Сегменты партнёров</Text>
          </View>
        </View>
        <View style={styles.segmentsList}>
          {segmentEntries.map(([key, value]) => {
            const pct = ((value as number) / segmentsTotal) * 100;
            const color = SEGMENT_COLORS[key] ?? colors.mutedForeground;
            return (
              <View key={key} style={styles.segmentRow}>
                <View style={[styles.segmentDot, { backgroundColor: color }]} />
                <Text style={[styles.segmentLabel, { color: colors.foreground }]}>
                  {SEGMENT_LABELS[key] ?? key}
                </Text>
                <Text style={[styles.segmentValue, { color: colors.mutedForeground }]}>
                  {value} · {pct.toFixed(0)}%
                </Text>
              </View>
            );
          })}
        </View>
      </View>

      {topAgents.length > 0 && (
        <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.sectionHead}>
            <View style={styles.sectionHeadLeft}>
              <Award size={16} color={colors.primary} />
              <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Топ партнёров</Text>
            </View>
            <Pressable onPress={() => router.push("/manager/agents" as never)}>
              <Text style={[styles.seeAll, { color: colors.primary }]}>Все</Text>
            </Pressable>
          </View>
          <View style={styles.topList}>
            {topAgents.slice(0, 5).map((agent) => {
              const tierColor = TIER_COLORS[agent.tier] ?? "#71717a";
              return (
                <Pressable
                  key={agent.id}
                  style={({ pressed }) => [
                    styles.topItem,
                    { borderTopColor: colors.border, opacity: pressed ? 0.7 : 1 },
                  ]}
                  onPress={() => router.push(`/manager/agents/${agent.id}` as never)}
                >
                  <Text style={[styles.topRank, { color: colors.mutedForeground }]}>#{agent.rank}</Text>
                  <View style={styles.topMain}>
                    <Text style={[styles.topName, { color: colors.foreground }]} numberOfLines={1}>
                      {agent.fullName}
                    </Text>
                    <View style={styles.topMeta}>
                      <View style={[styles.tierChip, { backgroundColor: tierColor + "20" }]}>
                        <Text style={[styles.tierChipText, { color: tierColor }]}>
                          {TIER_LABELS[agent.tier] ?? agent.tier}
                        </Text>
                      </View>
                      <Text style={[styles.topMetaText, { color: colors.mutedForeground }]}>
                        {agent.wonLeads}/{agent.totalLeads} лидов
                      </Text>
                    </View>
                  </View>
                  <View style={styles.topRight}>
                    <Text style={[styles.topRevenue, { color: colors.success }]}>
                      {formatCurrency(agent.revenue)}
                    </Text>
                    <ChevronRight size={14} color={colors.mutedForeground} />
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
  content: { padding: 16, gap: 12 },
  centered: { flex: 1, alignItems: "center", justifyContent: "center" },
  welcomeCard: { borderRadius: 16, padding: 18, borderWidth: 1 },
  welcomeGreeting: { fontSize: 12, marginBottom: 2 },
  welcomeName: { fontSize: 22, fontWeight: "800" as const, letterSpacing: -0.3 },
  managerId: { fontSize: 12, marginTop: 6 },
  alertCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1,
  },
  alertText: { fontSize: 13, fontWeight: "600" as const, flex: 1 },
  summaryGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  summaryCard: {
    width: (width - 40) / 2,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
  },
  summaryIcon: {
    width: 32,
    height: 32,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 10,
  },
  summaryValue: { fontSize: 18, fontWeight: "800" as const, letterSpacing: -0.3 },
  summaryLabel: { fontSize: 11, marginTop: 2 },
  section: { borderRadius: 16, padding: 16, borderWidth: 1 },
  sectionHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 14 },
  sectionHeadLeft: { flexDirection: "row", alignItems: "center", gap: 8 },
  sectionTitle: { fontSize: 15, fontWeight: "700" as const },
  seeAll: { fontSize: 13, fontWeight: "600" as const },
  convBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 },
  convBadgeText: { fontSize: 12, fontWeight: "800" as const },
  funnelList: { gap: 10 },
  funnelRow: { gap: 4 },
  funnelLabelRow: { flexDirection: "row", justifyContent: "space-between" },
  funnelLabel: { fontSize: 13, fontWeight: "600" as const },
  funnelCount: { fontSize: 13, fontWeight: "700" as const },
  funnelBar: { height: 8, borderRadius: 4, overflow: "hidden" },
  funnelBarFill: { height: "100%" as unknown as number, borderRadius: 4 },
  segmentsList: { gap: 12 },
  segmentRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  segmentDot: { width: 10, height: 10, borderRadius: 5 },
  segmentLabel: { fontSize: 13, fontWeight: "600" as const, flex: 1 },
  segmentValue: { fontSize: 12 },
  topList: { gap: 0 },
  topItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  topRank: { fontSize: 12, fontWeight: "700" as const, width: 24 },
  topMain: { flex: 1, gap: 4 },
  topName: { fontSize: 14, fontWeight: "700" as const },
  topMeta: { flexDirection: "row", alignItems: "center", gap: 8 },
  tierChip: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8 },
  tierChipText: { fontSize: 10, fontWeight: "700" as const },
  topMetaText: { fontSize: 11 },
  topRight: { flexDirection: "row", alignItems: "center", gap: 4 },
  topRevenue: { fontSize: 13, fontWeight: "800" as const },
});
