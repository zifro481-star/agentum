import React, { useState, useCallback, useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  ActivityIndicator,
  RefreshControl,
  Alert,
  Platform,
} from "react-native";
import { Stack } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import {
  FileText,
  Copy,
  MessageCircle,
  Megaphone,
  BookOpen,
  Check,
} from "lucide-react-native";
import * as Clipboard from "expo-clipboard";
import { useTheme } from "@/hooks/useTheme";
import { marketingApi, referralApi } from "@/services/api";
import type { MarketingAsset } from "@/types";

const CATEGORIES = [
  { key: "all", label: "Все" },
  { key: "social", label: "Соцсети" },
  { key: "direct", label: "Личные" },
  { key: "howto", label: "Инструкции" },
  { key: "scripts", label: "Скрипты" },
] as const;

const TYPE_CONFIG: Record<string, { label: string; color: string; icon: typeof FileText }> = {
  post: { label: "Пост", color: "#3b82f6", icon: FileText },
  message: { label: "Сообщение", color: "#8b5cf6", icon: MessageCircle },
  cta: { label: "Призыв", color: "#f59e0b", icon: Megaphone },
  guide: { label: "Руководство", color: "#22c55e", icon: BookOpen },
  hook: { label: "Крючок", color: "#ec4899", icon: Megaphone },
};

export default function MaterialsScreen() {
  const { colors } = useTheme();
  const [category, setCategory] = useState<string>("all");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());

  const { data: assets = [], isLoading, refetch, isRefetching } = useQuery({
    queryKey: ["marketing-assets"],
    queryFn: marketingApi.list,
  });

  const { data: referralData } = useQuery({
    queryKey: ["referral"],
    queryFn: referralApi.get,
    staleTime: 60000,
  });

  const refLink = referralData?.refLink ?? "https://agentum.club/register";

  const filtered = useMemo(() => {
    const published = assets.filter((a) => a.status === "published");
    if (category === "all") return published;
    return published.filter((a) => a.category === category);
  }, [assets, category]);

  const handleCopy = useCallback(async (id: string, content: string) => {
    try {
      if (Platform.OS === "web") {
        await navigator.clipboard.writeText(content);
      } else {
        await Clipboard.setStringAsync(content);
      }
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
      console.log("[Materials] Copied to clipboard");
    } catch (err) {
      console.log("[Materials] Copy failed:", err);
      Alert.alert("Ошибка", "Не удалось скопировать текст");
    }
  }, []);

  const renderAsset = useCallback(
    ({ item }: { item: MarketingAsset }) => {
      const typeConfig = TYPE_CONFIG[item.type] ?? TYPE_CONFIG.post;
      const TypeIcon = typeConfig.icon;
      const isCopied = copiedId === item.id;
      const isExpanded = expandedIds.has(item.id);

      return (
        <Pressable
          style={[
            styles.assetCard,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
          onPress={() => {
            setExpandedIds((prev) => {
              const next = new Set(prev);
              next.has(item.id) ? next.delete(item.id) : next.add(item.id);
              return next;
            });
          }}
        >
          <View style={styles.assetHeader}>
            <View
              style={[
                styles.typeBadge,
                { backgroundColor: typeConfig.color + "15" },
              ]}
            >
              <TypeIcon size={14} color={typeConfig.color} />
              <Text style={[styles.typeText, { color: typeConfig.color }]}>
                {typeConfig.label}
              </Text>
            </View>
          </View>
          <Text style={[styles.assetTitle, { color: colors.foreground }]}>
            {item.title}
          </Text>
          {item.description ? (
            <Text style={[styles.assetDesc, { color: colors.mutedForeground }]}>
              {item.description}
            </Text>
          ) : null}
          <Text
            style={[styles.assetContent, { color: colors.foreground }]}
            numberOfLines={isExpanded ? undefined : 4}
          >
            {item.body.replace(/\{REF_LINK\}/g, refLink)}
          </Text>
          <Pressable
            style={({ pressed }) => [
              styles.copyBtn,
              {
                backgroundColor: isCopied ? colors.success + "15" : colors.primary + "10",
                borderColor: isCopied ? colors.success + "30" : colors.primary + "25",
                opacity: pressed ? 0.7 : 1,
              },
            ]}
            onPress={() => void handleCopy(item.id, item.body.replace(/\{REF_LINK\}/g, refLink))}
          >
            {isCopied ? (
              <>
                <Check size={16} color={colors.success} />
                <Text style={[styles.copyText, { color: colors.success }]}>
                  Скопировано
                </Text>
              </>
            ) : (
              <>
                <Copy size={16} color={colors.primary} />
                <Text style={[styles.copyText, { color: colors.primary }]}>
                  Копировать
                </Text>
              </>
            )}
          </Pressable>
        </Pressable>
      );
    },
    [colors, copiedId, expandedIds, handleCopy]
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Stack.Screen options={{ title: "Материалы" }} />

      <View style={styles.filterRow}>
        {CATEGORIES.map((c) => (
          <Pressable
            key={c.key}
            style={[
              styles.filterChip,
              {
                backgroundColor: category === c.key ? colors.primary : colors.muted,
                borderColor: category === c.key ? colors.primary : colors.border,
              },
            ]}
            onPress={() => setCategory(c.key)}
          >
            <Text
              style={[
                styles.filterText,
                {
                  color: category === c.key ? "#fff" : colors.mutedForeground,
                },
              ]}
            >
              {c.label}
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
          renderItem={renderAsset}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={() => void refetch()}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <View style={[styles.emptyIcon, { backgroundColor: "#f59e0b15" }]}>
                <FileText size={32} color="#f59e0b" />
              </View>
              <Text style={[styles.emptyTitle, { color: colors.foreground }]}>
                Нет материалов
              </Text>
              <Text style={[styles.emptyDesc, { color: colors.mutedForeground }]}>
                В этой категории пока нет доступных материалов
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
  filterRow: {
    flexDirection: "row",
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 8,
    flexWrap: "wrap",
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
  },
  filterText: { fontSize: 13, fontWeight: "600" as const },
  listContent: { padding: 16, paddingTop: 4, gap: 10 },
  assetCard: { borderRadius: 14, padding: 16, borderWidth: 1 },
  assetHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  typeBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  typeText: { fontSize: 11, fontWeight: "700" as const },
  assetTitle: { fontSize: 16, fontWeight: "700" as const, marginBottom: 4 },
  assetDesc: { fontSize: 12, marginBottom: 8 },
  assetContent: { fontSize: 14, lineHeight: 20, marginBottom: 14 },
  copyBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
  },
  copyText: { fontSize: 14, fontWeight: "600" as const },
  emptyState: { alignItems: "center", paddingTop: 60, paddingHorizontal: 40 },
  emptyIcon: {
    width: 64,
    height: 64,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  emptyTitle: { fontSize: 18, fontWeight: "700" as const, marginBottom: 8 },
  emptyDesc: { fontSize: 14, textAlign: "center" as const, lineHeight: 20 },
});
