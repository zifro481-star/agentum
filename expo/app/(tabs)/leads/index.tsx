import React, { useState, useCallback, useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  ActivityIndicator,
  RefreshControl,
  TextInput,
} from "react-native";
import { useQuery } from "@tanstack/react-query";
import { Plus, Phone, MapPin, Clock, Search, X } from "lucide-react-native";
import { Stack, useRouter } from "expo-router";
import { useTheme } from "@/hooks/useTheme";
import { leadsApi } from "@/services/api";
import type { Lead } from "@/types";

const STATUS_MAP: Record<string, { label: string; color: string }> = {
  new: { label: "Новый", color: "#3b82f6" },
  contacted: { label: "Контакт", color: "#8b5cf6" },
  qualified: { label: "Квалиф.", color: "#06b6d4" },
  proposal: { label: "Предложение", color: "#f59e0b" },
  negotiation: { label: "Переговоры", color: "#f97316" },
  won: { label: "Выигран", color: "#22c55e" },
  lost: { label: "Потерян", color: "#ef4444" },
};

const ACTIVE_STATUSES = ["new", "contacted", "qualified", "proposal", "negotiation"];
const CLOSED_STATUSES = ["won", "lost"];

function formatDate(dateStr: string): string {
  try {
    return new Date(dateStr).toLocaleDateString("ru-RU", { day: "numeric", month: "short" });
  } catch {
    return dateStr;
  }
}

export default function LeadsScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const [filter, setFilter] = useState<"all" | "active" | "closed">("all");
  const [search, setSearch] = useState("");

  const { data: leads = [], isLoading, refetch, isRefetching } = useQuery({
    queryKey: ["leads"],
    queryFn: leadsApi.list,
  });

  const filteredLeads = useMemo(() => {
    let result = leads;
    if (filter === "active") result = result.filter((l) => ACTIVE_STATUSES.includes(l.status));
    if (filter === "closed") result = result.filter((l) => CLOSED_STATUSES.includes(l.status));
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter((l) => l.fullName.toLowerCase().includes(q));
    }
    return result;
  }, [leads, filter, search]);

  const filters: Array<{ key: "all" | "active" | "closed"; label: string }> = [
    { key: "all", label: "Все" },
    { key: "active", label: "Активные" },
    { key: "closed", label: "Закрытые" },
  ];

  const renderLead = useCallback(
    ({ item }: { item: Lead }) => {
      const status = STATUS_MAP[item.status] ?? { label: item.status, color: colors.mutedForeground };
      return (
        <Pressable
          style={({ pressed }) => [
            styles.leadCard,
            { backgroundColor: colors.card, borderColor: colors.border, opacity: pressed ? 0.8 : 1 },
          ]}
          onPress={() => router.push(`/leads/${item.id}` as never)}
          testID={`lead-${item.id}`}
        >
          <View style={styles.leadHeader}>
            <Text style={[styles.leadName, { color: colors.foreground }]} numberOfLines={1}>
              {item.fullName}
            </Text>
            <View style={[styles.statusBadge, { backgroundColor: status.color + "20" }]}>
              <Text style={[styles.statusText, { color: status.color }]}>{status.label}</Text>
            </View>
          </View>
          <View style={styles.leadDetails}>
            <View style={styles.detailRow}>
              <Phone size={13} color={colors.mutedForeground} />
              <Text style={[styles.detailText, { color: colors.mutedForeground }]}>{item.phone}</Text>
            </View>
            {item.city ? (
              <View style={styles.detailRow}>
                <MapPin size={13} color={colors.mutedForeground} />
                <Text style={[styles.detailText, { color: colors.mutedForeground }]}>{item.city}</Text>
              </View>
            ) : null}
          </View>
          <View style={[styles.leadFooter, { borderTopColor: colors.border }]}>
            <View style={styles.detailRow}>
              <Clock size={12} color={colors.mutedForeground} />
              <Text style={[styles.footerText, { color: colors.mutedForeground }]}>{formatDate(item.createdAt)}</Text>
            </View>
          </View>
        </Pressable>
      );
    },
    [colors, router]
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Stack.Screen
        options={{
          headerRight: () => (
            <Pressable
              style={[styles.addButton, { backgroundColor: colors.primary }]}
              onPress={() => router.push("/leads/create" as never)}
              testID="add-lead"
            >
              <Plus size={18} color="#fff" />
            </Pressable>
          ),
        }}
      />

      <View style={[styles.searchRow, { backgroundColor: colors.inputBackground, borderColor: colors.inputBorder }]}>
        <Search size={16} color={colors.mutedForeground} />
        <TextInput
          style={[styles.searchInput, { color: colors.foreground }]}
          placeholder="Поиск по имени..."
          placeholderTextColor={colors.mutedForeground}
          value={search}
          onChangeText={setSearch}
          testID="search-leads"
        />
        {search.length > 0 && (
          <Pressable onPress={() => setSearch("")} hitSlop={8}>
            <X size={16} color={colors.mutedForeground} />
          </Pressable>
        )}
      </View>

      <View style={styles.filterRow}>
        {filters.map((f) => (
          <Pressable
            key={f.key}
            style={[
              styles.filterChip,
              {
                backgroundColor: filter === f.key ? colors.primary : colors.muted,
                borderColor: filter === f.key ? colors.primary : colors.border,
              },
            ]}
            onPress={() => setFilter(f.key)}
          >
            <Text style={[styles.filterText, { color: filter === f.key ? "#fff" : colors.mutedForeground }]}>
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
          data={filteredLeads}
          keyExtractor={(item) => item.id}
          renderItem={renderLead}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => void refetch()} />}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Text style={[styles.emptyTitle, { color: colors.foreground }]}>Нет лидов</Text>
              <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
                Добавьте первого клиента, нажав + в правом верхнем углу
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
  leadCard: { borderRadius: 14, padding: 16, borderWidth: 1 },
  leadHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 10 },
  leadName: { fontSize: 16, fontWeight: "700" as const, flex: 1, marginRight: 8 },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  statusText: { fontSize: 12, fontWeight: "700" as const },
  leadDetails: { gap: 6, marginBottom: 10 },
  detailRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  detailText: { fontSize: 13 },
  leadFooter: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingTop: 10, borderTopWidth: StyleSheet.hairlineWidth },
  footerText: { fontSize: 12 },
  centered: { flex: 1, alignItems: "center", justifyContent: "center" },
  emptyState: { alignItems: "center", paddingTop: 60, paddingHorizontal: 32 },
  emptyTitle: { fontSize: 18, fontWeight: "700" as const, marginBottom: 8 },
  emptyText: { fontSize: 14, textAlign: "center" as const, lineHeight: 20 },
  addButton: { width: 32, height: 32, borderRadius: 10, alignItems: "center", justifyContent: "center", marginRight: 4 },
});
