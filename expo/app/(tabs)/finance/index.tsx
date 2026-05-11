import React, { useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowUpRight,
  ArrowDownRight,
  Clock,
  CheckCircle,
  XCircle,
  Loader,
} from "lucide-react-native";
import { useTheme } from "@/hooks/useTheme";
import { useAuth } from "@/contexts/AuthContext";
import { payoutsApi } from "@/services/api";
import type { Payout } from "@/types";

const STATUS_CONFIG: Record<string, { label: string; color: string; icon: typeof Clock }> = {
  pending: { label: "Ожидание", color: "#f59e0b", icon: Clock },
  processing: { label: "В обработке", color: "#3b82f6", icon: Loader },
  paid: { label: "Выплачено", color: "#22c55e", icon: CheckCircle },
  rejected: { label: "Отклонено", color: "#ef4444", icon: XCircle },
};

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("ru-RU", {
    style: "currency",
    currency: "RUB",
    maximumFractionDigits: 0,
  }).format(amount);
}

function formatDate(dateStr: string): string {
  try {
    const date = new Date(dateStr);
    return date.toLocaleDateString("ru-RU", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  } catch {
    return dateStr;
  }
}

export default function FinanceScreen() {
  const { colors } = useTheme();
  const { user } = useAuth();

  const { data: payouts = [], isLoading, refetch, isRefetching } = useQuery({
    queryKey: ["payouts"],
    queryFn: payoutsApi.list,
  });

  const totalPaid = payouts
    .filter((p) => p.status === "paid")
    .reduce((sum, p) => sum + p.amount, 0);

  const totalPending = payouts
    .filter((p) => p.status === "pending" || p.status === "processing")
    .reduce((sum, p) => sum + p.amount, 0);

  const renderPayout = useCallback(
    ({ item }: { item: Payout }) => {
      const config = STATUS_CONFIG[item.status] ?? STATUS_CONFIG.pending;
      const StatusIcon = config.icon;
      const isPaid = item.status === "paid";

      return (
        <View style={[styles.payoutCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.payoutLeft}>
            <View style={[styles.payoutIconContainer, { backgroundColor: config.color + "15" }]}>
              {isPaid ? (
                <ArrowUpRight size={18} color={config.color} />
              ) : (
                <StatusIcon size={18} color={config.color} />
              )}
            </View>
            <View style={styles.payoutInfo}>
              <Text style={[styles.payoutAmount, { color: colors.foreground }]}>
                {formatCurrency(item.amount)}
              </Text>
              <Text style={[styles.payoutDate, { color: colors.mutedForeground }]}>
                {formatDate(item.createdAt)}
              </Text>
            </View>
          </View>
          <View style={styles.payoutRight}>
            <View style={[styles.payoutStatusBadge, { backgroundColor: config.color + "15" }]}>
              <Text style={[styles.payoutStatusText, { color: config.color }]}>
                {config.label}
              </Text>
            </View>
            {item.commissionRate > 0 && (
              <Text style={[styles.commissionText, { color: colors.mutedForeground }]}>
                {item.commissionRate}%
              </Text>
            )}
          </View>
        </View>
      );
    },
    [colors]
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.summaryRow}>
        <View style={[styles.summaryCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={[styles.summaryIcon, { backgroundColor: "#22c55e15" }]}>
            <ArrowUpRight size={20} color="#22c55e" />
          </View>
          <Text style={[styles.summaryLabel, { color: colors.mutedForeground }]}>Получено</Text>
          <Text style={[styles.summaryValue, { color: colors.foreground }]}>
            {formatCurrency(totalPaid)}
          </Text>
        </View>
        <View style={[styles.summaryCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={[styles.summaryIcon, { backgroundColor: "#f59e0b15" }]}>
            <Clock size={20} color="#f59e0b" />
          </View>
          <Text style={[styles.summaryLabel, { color: colors.mutedForeground }]}>Ожидается</Text>
          <Text style={[styles.summaryValue, { color: colors.foreground }]}>
            {formatCurrency(totalPending)}
          </Text>
        </View>
      </View>

      <View style={[styles.totalCard, { backgroundColor: colors.primary + "10", borderColor: colors.primary + "30" }]}>
        <Text style={[styles.totalLabel, { color: colors.primary }]}>Общий доход</Text>
        <Text style={[styles.totalValue, { color: colors.foreground }]}>
          {formatCurrency(user?.totalRevenue ?? 0)}
        </Text>
      </View>

      <Text style={[styles.historyTitle, { color: colors.foreground }]}>
        История выплат
      </Text>

      {isLoading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <FlatList
          data={payouts}
          keyExtractor={(item) => item.id}
          renderItem={renderPayout}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={isRefetching} onRefresh={() => void refetch()} />
          }
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <ArrowDownRight size={40} color={colors.mutedForeground} />
              <Text style={[styles.emptyTitle, { color: colors.foreground }]}>
                Нет выплат
              </Text>
              <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
                Здесь появятся ваши комиссионные выплаты
              </Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  summaryRow: {
    flexDirection: "row",
    paddingHorizontal: 16,
    paddingTop: 16,
    gap: 10,
  },
  summaryCard: {
    flex: 1,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
  },
  summaryIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 10,
  },
  summaryLabel: {
    fontSize: 12,
    marginBottom: 2,
  },
  summaryValue: {
    fontSize: 18,
    fontWeight: "800" as const,
  },
  totalCard: {
    marginHorizontal: 16,
    marginTop: 10,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  totalLabel: {
    fontSize: 14,
    fontWeight: "600" as const,
  },
  totalValue: {
    fontSize: 20,
    fontWeight: "800" as const,
  },
  historyTitle: {
    fontSize: 17,
    fontWeight: "700" as const,
    paddingHorizontal: 16,
    paddingTop: 20,
    paddingBottom: 10,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 32,
    gap: 8,
  },
  payoutCard: {
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  payoutLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    flex: 1,
  },
  payoutIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  payoutInfo: {
    flex: 1,
  },
  payoutAmount: {
    fontSize: 16,
    fontWeight: "700" as const,
  },
  payoutDate: {
    fontSize: 12,
    marginTop: 2,
  },
  payoutRight: {
    alignItems: "flex-end",
    gap: 4,
  },
  payoutStatusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  payoutStatusText: {
    fontSize: 11,
    fontWeight: "700" as const,
  },
  commissionText: {
    fontSize: 11,
  },
  centered: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyState: {
    alignItems: "center",
    paddingTop: 60,
    gap: 8,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: "700" as const,
  },
  emptyText: {
    fontSize: 14,
    textAlign: "center",
  },
});
