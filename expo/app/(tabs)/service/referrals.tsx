import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  ActivityIndicator,
  RefreshControl,
  Alert,
  Share,
} from "react-native";
import { Stack } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import {
  Link2,
  Copy,
  Share2,
  MousePointerClick,
  UserPlus,
  Trophy,
  Check,
  Medal,
} from "lucide-react-native";
import * as Clipboard from "expo-clipboard";
import { useTheme } from "@/hooks/useTheme";
import { referralApi } from "@/services/api";

export default function ReferralsScreen() {
  const { colors } = useTheme();
  const [copied, setCopied] = useState(false);

  const { data, isLoading, refetch, isRefetching } = useQuery({
    queryKey: ["referral"],
    queryFn: referralApi.get,
  });

  const refLink = data?.refLink || (data?.refCode ? `https://agentum.club/register?ref=${data.refCode}` : null);

  const handleCopy = useCallback(async () => {
    if (!refLink) {
      Alert.alert("Ошибка", "Реферальная ссылка недоступна");
      return;
    }
    try {
      await Clipboard.setStringAsync(refLink);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      Alert.alert("Ошибка", "Не удалось скопировать ссылку");
    }
  }, [refLink]);

  const handleShare = useCallback(async () => {
    if (!refLink) {
      Alert.alert("Ошибка", "Реферальная ссылка недоступна");
      return;
    }
    try {
      await Share.share({
        message: `Присоединяйтесь к партнёрской сети Агентум Про!\n${refLink}`,
      });
    } catch (err) {
      console.log("[Referrals] Share failed:", err);
    }
  }, [refLink]);

  if (isLoading) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        <Stack.Screen options={{ title: "Рефералы" }} />
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  const stats = [
    { label: "Клики", value: data?.clicks ?? 0, icon: MousePointerClick, color: "#3b82f6" },
    { label: "Лиды", value: data?.leads ?? 0, icon: UserPlus, color: "#8b5cf6" },
    { label: "Выиграно", value: data?.won ?? 0, icon: Trophy, color: "#22c55e" },
  ];

  const getRankColor = (rank: number): string => {
    if (rank === 1) return "#f59e0b";
    if (rank === 2) return "#a1a1aa";
    if (rank === 3) return "#cd7f32";
    return colors.mutedForeground;
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl refreshing={isRefetching} onRefresh={() => void refetch()} />
      }
    >
      <Stack.Screen options={{ title: "Рефералы" }} />

      <View
        style={[
          styles.linkCard,
          { backgroundColor: colors.card, borderColor: colors.border },
        ]}
      >
        <View style={[styles.linkIcon, { backgroundColor: "#ec489915" }]}>
          <Link2 size={24} color="#ec4899" />
        </View>
        <Text style={[styles.linkTitle, { color: colors.foreground }]}>
          Ваша реферальная ссылка
        </Text>
        <View
          style={[
            styles.linkBox,
            { backgroundColor: colors.muted, borderColor: colors.border },
          ]}
        >
          <Text
            style={[styles.linkText, { color: colors.foreground }]}
            numberOfLines={1}
            selectable
          >
            {refLink ?? "—"}
          </Text>
        </View>
        <View style={styles.linkActions}>
          <Pressable
            style={({ pressed }) => [
              styles.actionBtn,
              {
                backgroundColor: copied ? colors.success + "15" : colors.primary + "10",
                borderColor: copied ? colors.success + "30" : colors.primary + "25",
                opacity: pressed ? 0.7 : 1,
                flex: 1,
              },
            ]}
            onPress={() => void handleCopy()}
          >
            {copied ? (
              <Check size={16} color={colors.success} />
            ) : (
              <Copy size={16} color={colors.primary} />
            )}
            <Text
              style={[
                styles.actionText,
                { color: copied ? colors.success : colors.primary },
              ]}
            >
              {copied ? "Скопировано" : "Копировать"}
            </Text>
          </Pressable>
          <Pressable
            style={({ pressed }) => [
              styles.actionBtn,
              {
                backgroundColor: "#ec489910",
                borderColor: "#ec489925",
                opacity: pressed ? 0.7 : 1,
                flex: 1,
              },
            ]}
            onPress={() => void handleShare()}
          >
            <Share2 size={16} color="#ec4899" />
            <Text style={[styles.actionText, { color: "#ec4899" }]}>
              Поделиться
            </Text>
          </Pressable>
        </View>
        {data?.refCode ? (
          <Text style={[styles.refCode, { color: colors.mutedForeground }]}>
            Код: {data.refCode}
          </Text>
        ) : null}
      </View>

      <View style={styles.statsRow}>
        {stats.map((stat, idx) => {
          const Icon = stat.icon;
          return (
            <View
              key={idx}
              style={[
                styles.statCard,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}
            >
              <View
                style={[styles.statIcon, { backgroundColor: stat.color + "15" }]}
              >
                <Icon size={18} color={stat.color} />
              </View>
              <Text style={[styles.statValue, { color: colors.foreground }]}>
                {stat.value}
              </Text>
              <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>
                {stat.label}
              </Text>
            </View>
          );
        })}
      </View>

      {data?.leaderboard && data.leaderboard.length > 0 && (
        <View
          style={[
            styles.leaderboardCard,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <View style={styles.leaderboardHeader}>
            <Medal size={18} color="#f59e0b" />
            <Text style={[styles.leaderboardTitle, { color: colors.foreground }]}>
              Лидерборд
            </Text>
          </View>
          {data.leaderboard.map((entry, idx) => (
            <View
              key={idx}
              style={[
                styles.leaderboardRow,
                idx < data.leaderboard.length - 1
                  ? { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border }
                  : {},
              ]}
            >
              <View
                style={[
                  styles.rankCircle,
                  { backgroundColor: getRankColor(entry.rank) + "20" },
                ]}
              >
                <Text
                  style={[
                    styles.rankNum,
                    { color: getRankColor(entry.rank) },
                  ]}
                >
                  {entry.rank}
                </Text>
              </View>
              <Text
                style={[styles.leaderName, { color: colors.foreground }]}
                numberOfLines={1}
              >
                {entry.name}
              </Text>
              <Text
                style={[
                  styles.leaderScore,
                  { color: colors.mutedForeground },
                ]}
              >
                {entry.referrals} реф.
              </Text>
            </View>
          ))}
        </View>
      )}
      <View style={{ height: 32 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  centered: { flex: 1, alignItems: "center", justifyContent: "center" },
  content: { padding: 16 },
  linkCard: {
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    alignItems: "center",
    marginBottom: 14,
  },
  linkIcon: {
    width: 56,
    height: 56,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },
  linkTitle: { fontSize: 17, fontWeight: "700" as const, marginBottom: 14 },
  linkBox: {
    width: "100%",
    borderRadius: 12,
    borderWidth: 1,
    padding: 14,
    marginBottom: 14,
  },
  linkText: { fontSize: 14, textAlign: "center" as const },
  linkActions: { flexDirection: "row", gap: 10, width: "100%" },
  actionBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    height: 42,
    borderRadius: 12,
    borderWidth: 1,
  },
  actionText: { fontSize: 14, fontWeight: "600" as const },
  refCode: { fontSize: 12, marginTop: 10 },
  statsRow: { flexDirection: "row", gap: 8, marginBottom: 14 },
  statCard: {
    flex: 1,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    alignItems: "center",
  },
  statIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
  statValue: { fontSize: 20, fontWeight: "800" as const },
  statLabel: { fontSize: 11, marginTop: 2 },
  leaderboardCard: {
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
  },
  leaderboardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 14,
  },
  leaderboardTitle: { fontSize: 16, fontWeight: "700" as const },
  leaderboardRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    gap: 12,
  },
  rankCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  rankNum: { fontSize: 14, fontWeight: "800" as const },
  leaderName: { flex: 1, fontSize: 15, fontWeight: "600" as const },
  leaderScore: { fontSize: 13 },
});
