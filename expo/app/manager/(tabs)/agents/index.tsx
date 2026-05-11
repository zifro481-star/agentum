import React, { useState, useMemo, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  TextInput,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { Search, X, Award, Activity, Clock } from "lucide-react-native";
import { useTheme } from "@/hooks/useTheme";
import { agentsApi } from "@/services/api";
import type { AgentSummary } from "@/types";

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

const LIFECYCLE_LABELS: Record<string, string> = {
  registered: "Зарегистр.",
  learning: "Обучается",
  activated: "Активирован",
  active: "Активный",
  sleeping: "Спящий",
  inactive: "Неактивный",
  blocked: "Заблокирован",
};

const LIFECYCLE_COLORS: Record<string, string> = {
  registered: "#3b82f6",
  learning: "#8b5cf6",
  activated: "#06b6d4",
  active: "#22c55e",
  sleeping: "#f59e0b",
  inactive: "#71717a",
  blocked: "#ef4444",
};

function getInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/);
  if (parts.length === 0 || !parts[0]) return "?";
  if (parts.length < 2) return parts[0].charAt(0).toUpperCase();
  return (parts[1].charAt(0) + parts[0].charAt(0)).toUpperCase();
}

function timeAgo(dateStr: string | null): string {
  if (!dateStr) return "—";
  const now = Date.now();
  const then = new Date(dateStr).getTime();
  const diff = now - then;
  const min = Math.floor(diff / 60000);
  if (min < 60) return `${Math.max(1, min)} мин`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}ч`;
  const days = Math.floor(hr / 24);
  if (days < 7) return `${days}д`;
  return new Date(dateStr).toLocaleDateString("ru-RU", { day: "numeric", month: "short" });
}

export default function ManagerAgentsScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [tierFilter, setTierFilter] = useState<"all" | "base" | "silver" | "gold">("all");

  const { data: agents = [], isLoading, refetch, isRefetching } = useQuery({
    queryKey: ["manager-agents"],
    queryFn: agentsApi.list,
  });

  const filtered = useMemo(() => {
    let r = agents;
    if (tierFilter !== "all") r = r.filter((a) => a.tier === tierFilter);
    if (search.trim()) {
      const q = search.toLowerCase();
      r = r.filter((a) => a.fullName?.toLowerCase().includes(q) || a.email?.toLowerCase().includes(q));
    }
    return r;
  }, [agents, tierFilter, search]);

  const tierFilters: Array<{ key: typeof tierFilter; label: string }> = [
    { key: "all", label: "Все" },
    { key: "gold", label: "Золото" },
    { key: "silver", label: "Серебро" },
    { key: "base", label: "Базовый" },
  ];

  const renderItem = useCallback(
    ({ item }: { item: AgentSummary }) => {
      const tierColor = TIER_COLORS[item.tier] ?? "#71717a";
      const lifecycleColor = LIFECYCLE_COLORS[item.lifecycle] ?? colors.mutedForeground;
      return (
        <Pressable
          style={({ pressed }) => [
            styles.card,
            { backgroundColor: colors.card, borderColor: colors.border, opacity: pressed ? 0.7 : 1 },
          ]}
          onPress={() => router.push(`/manager/agents/${item.id}` as never)}
        >
          <View style={[styles.avatar, { backgroundColor: tierColor + "20" }]}>
            <Text style={[styles.avatarText, { color: tierColor }]}>
              {getInitials(item.fullName || "")}
            </Text>
          </View>
          <View style={styles.main}>
            <View style={styles.nameRow}>
              <Text style={[styles.name, { color: colors.foreground }]} numberOfLines={1}>
                {item.fullName || "—"}
              </Text>
              <Text style={[styles.partnerNum, { color: colors.mutedForeground }]}>
                #{item.partnerNumber}
              </Text>
            </View>
            <View style={styles.metaRow}>
              <View style={[styles.tierChip, { backgroundColor: tierColor + "20" }]}>
                <Award size={10} color={tierColor} />
                <Text style={[styles.tierText, { color: tierColor }]}>{TIER_LABELS[item.tier]}</Text>
              </View>
              <View style={[styles.lifecycleChip, { backgroundColor: lifecycleColor + "20" }]}>
                <Text style={[styles.lifecycleText, { color: lifecycleColor }]}>
                  {LIFECYCLE_LABELS[item.lifecycle] ?? item.lifecycle}
                </Text>
              </View>
            </View>
            <View style={styles.statsRow}>
              <View style={styles.statItem}>
                <Activity size={11} color={colors.mutedForeground} />
                <Text style={[styles.statText, { color: colors.mutedForeground }]}>
                  {item.activeLeads}/{item.totalLeads} лидов
                </Text>
              </View>
              <View style={styles.statItem}>
                <Clock size={11} color={colors.mutedForeground} />
                <Text style={[styles.statText, { color: colors.mutedForeground }]}>
                  {timeAgo(item.lastActivityAt)}
                </Text>
              </View>
            </View>
          </View>
        </Pressable>
      );
    },
    [colors, router]
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.searchRow, { backgroundColor: colors.inputBackground, borderColor: colors.inputBorder }]}>
        <Search size={16} color={colors.mutedForeground} />
        <TextInput
          style={[styles.searchInput, { color: colors.foreground }]}
          placeholder="Поиск партнёра..."
          placeholderTextColor={colors.mutedForeground}
          value={search}
          onChangeText={setSearch}
        />
        {search.length > 0 && (
          <Pressable onPress={() => setSearch("")} hitSlop={8}>
            <X size={16} color={colors.mutedForeground} />
          </Pressable>
        )}
      </View>

      <View style={styles.filterRow}>
        {tierFilters.map((f) => (
          <Pressable
            key={f.key}
            style={[
              styles.filterChip,
              {
                backgroundColor: tierFilter === f.key ? colors.primary : colors.muted,
                borderColor: tierFilter === f.key ? colors.primary : colors.border,
              },
            ]}
            onPress={() => setTierFilter(f.key)}
          >
            <Text style={[styles.filterText, { color: tierFilter === f.key ? "#fff" : colors.mutedForeground }]}>
              {f.label}
            </Text>
          </Pressable>
        ))}
      </View>

      {isLoading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => void refetch()} />}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={[styles.emptyTitle, { color: colors.foreground }]}>Партнёров нет</Text>
              <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
                По заданным фильтрам никого не нашлось.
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
  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: 16,
    marginTop: 8,
    paddingHorizontal: 12,
    height: 42,
    borderRadius: 12,
    borderWidth: 1,
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 14, height: "100%" as unknown as number },
  filterRow: { flexDirection: "row", paddingHorizontal: 16, paddingVertical: 10, gap: 8 },
  filterChip: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20, borderWidth: 1 },
  filterText: { fontSize: 13, fontWeight: "600" as const },
  listContent: { padding: 16, paddingTop: 0, gap: 10 },
  centered: { flex: 1, alignItems: "center", justifyContent: "center" },
  card: { flexDirection: "row", gap: 12, borderRadius: 14, padding: 14, borderWidth: 1 },
  avatar: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
  avatarText: { fontSize: 14, fontWeight: "800" as const },
  main: { flex: 1, gap: 6 },
  nameRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  name: { fontSize: 15, fontWeight: "700" as const, flex: 1, marginRight: 8 },
  partnerNum: { fontSize: 11, fontWeight: "600" as const },
  metaRow: { flexDirection: "row", gap: 6 },
  tierChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  tierText: { fontSize: 10, fontWeight: "700" as const },
  lifecycleChip: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  lifecycleText: { fontSize: 10, fontWeight: "700" as const },
  statsRow: { flexDirection: "row", gap: 12 },
  statItem: { flexDirection: "row", alignItems: "center", gap: 4 },
  statText: { fontSize: 11 },
  empty: { alignItems: "center", paddingTop: 60, paddingHorizontal: 32 },
  emptyTitle: { fontSize: 18, fontWeight: "700" as const, marginBottom: 8 },
  emptyText: { fontSize: 14, textAlign: "center" as const, lineHeight: 20 },
});
