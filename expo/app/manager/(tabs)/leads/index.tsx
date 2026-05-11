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
  ScrollView,
} from "react-native";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { Search, X, Phone, MapPin, Clock, User as UserIcon } from "lucide-react-native";
import { useTheme } from "@/hooks/useTheme";
import { leadsApi } from "@/services/api";
import type { Lead, LeadStatus } from "@/types";

type FilterKey = "all" | "new" | "active" | "won" | "lost";

const STATUS_MAP: Record<LeadStatus, { label: string; color: string }> = {
  new: { label: "Новый", color: "#3b82f6" },
  contacted: { label: "Контакт", color: "#8b5cf6" },
  qualified: { label: "Квалиф.", color: "#06b6d4" },
  proposal: { label: "Предложение", color: "#f59e0b" },
  negotiation: { label: "Переговоры", color: "#f97316" },
  won: { label: "Выигран", color: "#22c55e" },
  lost: { label: "Потерян", color: "#ef4444" },
};

const FILTER_LABELS: Record<FilterKey, string> = {
  all: "Все",
  new: "Новые",
  active: "В работе",
  won: "Договор",
  lost: "Потерян",
};

const ACTIVE_STATUSES: LeadStatus[] = ["contacted", "qualified", "proposal", "negotiation"];

function formatDate(dateStr: string): string {
  try {
    return new Date(dateStr).toLocaleDateString("ru-RU", { day: "numeric", month: "short" });
  } catch {
    return dateStr;
  }
}

export default function ManagerLeadsScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const [filter, setFilter] = useState<FilterKey>("all");
  const [search, setSearch] = useState("");

  const { data: leads = [], isLoading, refetch, isRefetching } = useQuery({
    queryKey: ["manager-leads"],
    queryFn: leadsApi.list,
  });

  const filtered = useMemo(() => {
    let r = leads;
    if (filter === "new") r = r.filter((l) => l.status === "new");
    else if (filter === "active") r = r.filter((l) => ACTIVE_STATUSES.includes(l.status));
    else if (filter === "won") r = r.filter((l) => l.status === "won");
    else if (filter === "lost") r = r.filter((l) => l.status === "lost");
    if (search.trim()) {
      const q = search.toLowerCase();
      r = r.filter(
        (l) => l.fullName.toLowerCase().includes(q) || l.phone.includes(q)
      );
    }
    return r;
  }, [leads, filter, search]);

  const filters: FilterKey[] = ["all", "new", "active", "won", "lost"];

  const renderLead = useCallback(
    ({ item }: { item: Lead }) => {
      const status = STATUS_MAP[item.status] ?? { label: item.status, color: colors.mutedForeground };
      return (
        <Pressable
          style={({ pressed }) => [
            styles.card,
            { backgroundColor: colors.card, borderColor: colors.border, opacity: pressed ? 0.7 : 1 },
          ]}
          onPress={() => router.push(`/manager/leads/${item.id}` as never)}
        >
          <View style={styles.row}>
            <Text style={[styles.name, { color: colors.foreground }]} numberOfLines={1}>
              {item.fullName}
            </Text>
            <View style={[styles.statusBadge, { backgroundColor: status.color + "20" }]}>
              <Text style={[styles.statusText, { color: status.color }]}>{status.label}</Text>
            </View>
          </View>
          <View style={styles.detailsRow}>
            <View style={styles.detail}>
              <Phone size={12} color={colors.mutedForeground} />
              <Text style={[styles.detailText, { color: colors.mutedForeground }]}>{item.phone}</Text>
            </View>
            {item.city ? (
              <View style={styles.detail}>
                <MapPin size={12} color={colors.mutedForeground} />
                <Text style={[styles.detailText, { color: colors.mutedForeground }]}>{item.city}</Text>
              </View>
            ) : null}
          </View>
          <View style={[styles.footer, { borderTopColor: colors.border }]}>
            <View style={styles.detail}>
              <UserIcon size={11} color={colors.mutedForeground} />
              <Text style={[styles.footerText, { color: colors.mutedForeground }]}>
                {item.agentName || "—"}
              </Text>
            </View>
            <View style={styles.detail}>
              <Clock size={11} color={colors.mutedForeground} />
              <Text style={[styles.footerText, { color: colors.mutedForeground }]}>
                {formatDate(item.createdAt)}
              </Text>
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
          placeholder="Поиск по имени или телефону..."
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

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterRow}
      >
        {filters.map((f) => (
          <Pressable
            key={f}
            style={[
              styles.filterChip,
              {
                backgroundColor: filter === f ? colors.primary : colors.muted,
                borderColor: filter === f ? colors.primary : colors.border,
              },
            ]}
            onPress={() => setFilter(f)}
          >
            <Text style={[styles.filterText, { color: filter === f ? "#fff" : colors.mutedForeground }]}>
              {FILTER_LABELS[f]}
            </Text>
          </Pressable>
        ))}
      </ScrollView>

      {isLoading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item.id}
          renderItem={renderLead}
          contentContainerStyle={styles.listContent}
          refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => void refetch()} />}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={[styles.emptyTitle, { color: colors.foreground }]}>Лидов нет</Text>
              <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
                По текущему фильтру лидов не найдено.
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
  filterRow: { paddingHorizontal: 16, paddingVertical: 10, gap: 8 },
  filterChip: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20, borderWidth: 1 },
  filterText: { fontSize: 13, fontWeight: "600" as const },
  centered: { flex: 1, alignItems: "center", justifyContent: "center" },
  listContent: { padding: 16, paddingTop: 0, gap: 10 },
  card: { borderRadius: 14, padding: 14, borderWidth: 1 },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 10 },
  name: { fontSize: 15, fontWeight: "700" as const, flex: 1, marginRight: 8 },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 },
  statusText: { fontSize: 11, fontWeight: "700" as const },
  detailsRow: { flexDirection: "row", gap: 12, marginBottom: 10 },
  detail: { flexDirection: "row", alignItems: "center", gap: 4 },
  detailText: { fontSize: 12 },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  footerText: { fontSize: 11 },
  empty: { alignItems: "center", paddingTop: 60, paddingHorizontal: 32 },
  emptyTitle: { fontSize: 18, fontWeight: "700" as const, marginBottom: 8 },
  emptyText: { fontSize: 14, textAlign: "center" as const, lineHeight: 20 },
});
