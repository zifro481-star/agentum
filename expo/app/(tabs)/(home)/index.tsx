import React, { useRef, useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Animated,
  Dimensions,
} from "react-native";
import {
  Users,
  MessageSquare,
  TrendingUp,
  Percent,
  Plus,
  FileText,
  Link2,
  BookOpen,
  Send,
  ChevronRight,
  CheckCircle,
  Award,
  Clock,
  MapPin,
  Briefcase,
} from "lucide-react-native";
import { useRouter } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { useTheme } from "@/hooks/useTheme";
import { useAuth } from "@/contexts/AuthContext";
import { socialProofApi, statsApi, leadsApi, learningApi, telegramApi, announcementsApi } from "@/services/api";
import type { SocialProofEntry } from "@/types";


const { width } = Dimensions.get("window");

const STEPS = [
  { num: "1", text: "Найдите человека с проблемой долгов", color: "#3b82f6" },
  { num: "2", text: "Передайте контакт — создайте лида", color: "#8b5cf6" },
  { num: "3", text: "Менеджер берёт клиента в работу", color: "#06b6d4" },
  { num: "4", text: "Клиент заключает договор — статус «Won»", color: "#22c55e" },
  { num: "5", text: "Вы получаете вознаграждение в разделе «Финансы»", color: "#f59e0b" },
];

const STATUS_MAP: Record<string, { label: string; color: string }> = {
  new: { label: "Новый", color: "#3b82f6" },
  contacted: { label: "Контакт", color: "#8b5cf6" },
  qualified: { label: "Квалиф.", color: "#06b6d4" },
  proposal: { label: "Предложение", color: "#f59e0b" },
  negotiation: { label: "Переговоры", color: "#f97316" },
  won: { label: "Выигран", color: "#22c55e" },
  lost: { label: "Потерян", color: "#ef4444" },
};

function formatDate(dateStr: string): string {
  try {
    return new Date(dateStr).toLocaleDateString("ru-RU", { day: "numeric", month: "short" });
  } catch {
    return dateStr;
  }
}

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("ru-RU", {
    style: "currency",
    currency: "RUB",
    maximumFractionDigits: 0,
  }).format(amount);
}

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

function maskName(fullName: string): string {
  const parts = fullName.trim().split(/\s+/);
  if (parts.length < 2) return fullName;
  const lastName = parts[0];
  const firstName = parts[1];
  return `${firstName} ${lastName.charAt(0)}.`;
}

function timeAgo(dateStr: string): string {
  const now = Date.now();
  const then = new Date(dateStr).getTime();
  const diff = now - then;
  const sec = Math.floor(diff / 1000);
  if (sec < 60) return "только что";
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min} мин назад`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}ч назад`;
  if (hr < 48) return "вчера";
  const days = Math.floor(hr / 24);
  if (days < 7) return `${days}д назад`;
  return new Date(dateStr).toLocaleDateString("ru-RU", { day: "numeric", month: "short" });
}

function getInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/);
  if (parts.length < 2) return fullName.charAt(0).toUpperCase();
  return (parts[1].charAt(0) + parts[0].charAt(0)).toUpperCase();
}

function SocialProofCard({ entry, colors, theme }: { entry: SocialProofEntry; colors: any; theme: string }) {
  const tierColor = TIER_COLORS[entry.tier] ?? "#71717a";
  return (
    <View style={[styles.spCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.spCardHeader}>
        <View style={[styles.spAvatar, { backgroundColor: tierColor + "25" }]}>
          <Text style={[styles.spAvatarText, { color: tierColor }]}>{getInitials(entry.fullName)}</Text>
        </View>
        <View style={styles.spCardNameBlock}>
          <Text style={[styles.spCardName, { color: colors.foreground }]} numberOfLines={1}>
            {maskName(entry.fullName)}
          </Text>
          <View style={styles.spCardTierRow}>
            <View style={[styles.spTierBadge, { backgroundColor: tierColor + "20" }]}>
              <Text style={[styles.spTierText, { color: tierColor }]}>{TIER_LABELS[entry.tier] ?? entry.tier}</Text>
            </View>
            <Text style={[styles.spPartnerNum, { color: colors.mutedForeground }]}>#{entry.partnerNumber}</Text>
          </View>
        </View>
      </View>
      <View style={styles.spCardAmounts}>
        <View style={styles.spCardAmountBlock}>
          <Text style={[styles.spCardAmountLabel, { color: colors.mutedForeground }]}>Получил сейчас</Text>
          <Text style={[styles.spCardAmountValue, { color: "#22c55e" }]}>{formatCurrency(entry.lastPayout)}</Text>
        </View>
        <View style={[styles.spCardDivider, { backgroundColor: colors.border }]} />
        <View style={styles.spCardAmountBlock}>
          <Text style={[styles.spCardAmountLabel, { color: colors.mutedForeground }]}>Всего заработал</Text>
          <Text style={[styles.spCardAmountValue, { color: colors.foreground }]}>{formatCurrency(entry.totalEarned)}</Text>
        </View>
      </View>
      <View style={styles.spCardFooter}>
        <View style={styles.spCardFooterItem}>
          <Briefcase size={11} color={colors.mutedForeground} />
          <Text style={[styles.spCardFooterText, { color: colors.mutedForeground }]}>
            {entry.dealCount} {entry.dealCount === 1 ? "сделка" : entry.dealCount < 5 ? "сделки" : "сделок"}
          </Text>
        </View>
        <View style={styles.spCardFooterItem}>
          <Clock size={11} color={colors.mutedForeground} />
          <Text style={[styles.spCardFooterText, { color: colors.mutedForeground }]}>{timeAgo(entry.createdAt)}</Text>
        </View>
      </View>
    </View>
  );
}

export default function HomeScreen() {
  const { colors, theme } = useTheme();
  const { user } = useAuth();
  const router = useRouter();
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(20)).current;
  const [stepsExpanded, setStepsExpanded] = useState(false);

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 500, useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: 0, duration: 500, useNativeDriver: true }),
    ]).start();
  }, [fadeAnim, slideAnim]);

  const { data: socialProof } = useQuery({
    queryKey: ["social-proof"],
    queryFn: socialProofApi.get,
    staleTime: 60000,
  });

  const { data: stats } = useQuery({
    queryKey: ["stats"],
    queryFn: statsApi.get,
    staleTime: 30000,
  });

  const { data: recentLeads = [] } = useQuery({
    queryKey: ["leads"],
    queryFn: leadsApi.list,
    staleTime: 30000,
  });

  const { data: announcements = [] } = useQuery({
    queryKey: ["announcements"],
    queryFn: announcementsApi.list,
    staleTime: 60000,
  });

  const { data: learningProgress } = useQuery({
    queryKey: ["learning-progress"],
    queryFn: learningApi.progress,
    staleTime: 60000,
  });

  const { data: telegramStatus } = useQuery({
    queryKey: ["telegram-status"],
    queryFn: telegramApi.status,
    staleTime: 60000,
  });

  const onboardingItems = [
    { label: "Заполнить профиль", done: !!(user?.city && user?.phone), route: "/profile/edit" },
    { label: "Пройти обучение", done: learningProgress?.allRequiredDone ?? false, route: "/service/learning" },
    { label: "Передать первого доверителя", done: (user?.totalLeads ?? 0) > 0, route: "/leads/create" },
  ];
  const allOnboardingDone = onboardingItems.every((i) => i.done);
  const onboardingProgress = onboardingItems.filter((i) => i.done).length;

  const quickActions = [
    { label: "Передать\nдоверителя", icon: Plus, route: "/leads/create", color: "#3b82f6" },
    { label: "Чат с ИИ", icon: MessageSquare, route: "/service/ai-chat" as string, color: "#8b5cf6" },
    { label: "Материалы", icon: FileText, route: "/service/materials" as string, color: "#f59e0b" },
    { label: "Реф. ссылка", icon: Link2, route: "/service/referrals" as string, color: "#ec4899" },
    { label: "Обучение", icon: BookOpen, route: "/service/learning" as string, color: "#22c55e" },
    { label: "Написать\nменеджеру", icon: Send, route: "/service/messages" as string, color: "#8b5cf6" },
  ];

  const statCards = [
    { label: "Активные лиды", value: String(stats?.activeLeads ?? user?.activeLeads ?? 0), icon: Users, color: "#3b82f6" },
    { label: "Сообщения", value: String(stats?.unreadMessages ?? 0), icon: MessageSquare, color: "#8b5cf6" },
    { label: "Доход", value: formatCurrency(stats?.totalRevenue ?? user?.totalRevenue ?? 0), icon: TrendingUp, color: "#22c55e" },
    { label: "Конверсия", value: `${stats?.conversionRate ?? 0}%`, icon: Percent, color: "#f59e0b" },
  ];

  const displayLeads = recentLeads.slice(0, 4);

  const spEntries = socialProof?.entries ?? [];

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      showsVerticalScrollIndicator={false}
    >
      {/* Social Proof Banner */}
      <View style={[styles.spBanner, { backgroundColor: theme === "dark" ? "#0a2e1a" : "#dcfce7" }]}>
        <Text style={[styles.spBannerAmount, { color: "#22c55e" }]}>
          {formatCurrency(socialProof?.totalPaid ?? 0)}
        </Text>
        <Text style={[styles.spBannerLabel, { color: theme === "dark" ? "#86efac" : "#166534" }]}>
          выплачено партнёрам
        </Text>
        <View style={styles.spBannerStats}>
          <View style={styles.spBannerStat}>
            <Briefcase size={13} color={theme === "dark" ? "#86efac" : "#166534"} />
            <Text style={[styles.spBannerStatText, { color: theme === "dark" ? "#86efac" : "#166534" }]}>
              {socialProof?.totalDeals ?? 0} сделок
            </Text>
          </View>
          <View style={[styles.spBannerDot, { backgroundColor: theme === "dark" ? "#86efac" : "#166534" }]} />
          <View style={styles.spBannerStat}>
            <Users size={13} color={theme === "dark" ? "#86efac" : "#166534"} />
            <Text style={[styles.spBannerStatText, { color: theme === "dark" ? "#86efac" : "#166534" }]}>
              {socialProof?.totalPartners ?? 0} партнёров
            </Text>
          </View>
        </View>
      </View>

      {/* Social Proof Cards */}
      {spEntries.length > 0 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.spCardsContainer}
          style={styles.spCardsScroll}
        >
          {spEntries.map((entry) => (
            <SocialProofCard key={entry.id} entry={entry} colors={colors} theme={theme} />
          ))}
        </ScrollView>
      )}

      <Animated.View
        style={[styles.content, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}
      >
        <View style={[styles.welcomeCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.welcomeRow}>
            <View style={styles.welcomeTextBlock}>
              <Text style={[styles.welcomeGreeting, { color: colors.mutedForeground }]}>Добро пожаловать</Text>
              <Text style={[styles.welcomeName, { color: colors.foreground }]} numberOfLines={1}>
                {user?.fullName?.trim().split(/\s+/)[1] ?? user?.fullName ?? "Партнёр"}
              </Text>
            </View>
            {user?.tier && (
              <View style={[styles.tierBadge, { backgroundColor: (user.tier === "gold" ? "#f59e0b" : user.tier === "silver" ? "#a1a1aa" : "#71717a") + "20" }]}>
                <Award size={13} color={user.tier === "gold" ? "#f59e0b" : user.tier === "silver" ? "#a1a1aa" : "#71717a"} />
                <Text style={[styles.tierText, { color: user.tier === "gold" ? "#f59e0b" : user.tier === "silver" ? "#a1a1aa" : "#71717a" }]}>
                  {user.tier === "gold" ? "Золотой" : user.tier === "silver" ? "Серебряный" : "Базовый"}
                </Text>
              </View>
            )}
          </View>
          {user?.partnerNumber != null ? (
            <Text style={[styles.partnerId, { color: colors.mutedForeground }]}>Партнёр № {user.partnerNumber}</Text>
          ) : null}
        </View>

        <View style={styles.statsGrid}>
          {statCards.map((stat, idx) => {
            const Icon = stat.icon;
            return (
              <View key={idx} style={[styles.statCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <View style={[styles.statIcon, { backgroundColor: stat.color + "15" }]}>
                  <Icon size={16} color={stat.color} />
                </View>
                <Text style={[styles.statValue, { color: colors.foreground }]}>{stat.value}</Text>
                <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>{stat.label}</Text>
              </View>
            );
          })}
        </View>

        <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Быстрые действия</Text>
        <View style={styles.quickActionsGrid}>
          {quickActions.map((action, idx) => {
            const Icon = action.icon;
            return (
              <Pressable
                key={idx}
                style={({ pressed }) => [styles.quickActionChip, { backgroundColor: colors.card, borderColor: colors.border, opacity: pressed ? 0.7 : 1 }]}
                onPress={() => router.push(action.route as never)}
              >
                <View style={[styles.quickActionIconWrap, { backgroundColor: action.color + "15" }]}>
                  <Icon size={18} color={action.color} />
                </View>
                <Text style={[styles.quickActionText, { color: colors.foreground }]} numberOfLines={2}>{action.label}</Text>
              </Pressable>
            );
          })}
        </View>

        <Pressable onPress={() => setStepsExpanded(!stepsExpanded)}>
          <View style={[styles.stepsCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.stepsHeader}>
              <Text style={[styles.sectionTitle, { color: colors.foreground, marginBottom: 0 }]}>Как зарабатывать</Text>
              <ChevronRight
                size={18}
                color={colors.mutedForeground}
                style={{ transform: [{ rotate: stepsExpanded ? "90deg" : "0deg" }] }}
              />
            </View>
            {stepsExpanded && (
              <View style={styles.stepsList}>
                {STEPS.map((step, idx) => (
                  <View key={idx} style={styles.stepRow}>
                    <View style={[styles.stepNum, { backgroundColor: step.color + "20" }]}>
                      <Text style={[styles.stepNumText, { color: step.color }]}>{step.num}</Text>
                    </View>
                    <Text style={[styles.stepText, { color: colors.foreground }]}>{step.text}</Text>
                  </View>
                ))}
              </View>
            )}
          </View>
        </Pressable>

        {!allOnboardingDone && (
          <View style={[styles.onboardingCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.onboardingHeader}>
              <Text style={[styles.sectionTitle, { color: colors.foreground, marginBottom: 0 }]}>Онбординг</Text>
              <Text style={[styles.onboardingCount, { color: colors.primary }]}>{onboardingProgress}/{onboardingItems.length}</Text>
            </View>
            <View style={[styles.progressBar, { backgroundColor: colors.muted }]}>
              <View style={[styles.progressFill, { backgroundColor: colors.primary, width: `${(onboardingProgress / onboardingItems.length) * 100}%` }]} />
            </View>
            {onboardingItems.map((item, idx) => (
              <Pressable
                key={idx}
                style={({ pressed }) => [styles.onboardingRow, { opacity: pressed && !item.done ? 0.6 : 1 }]}
                onPress={() => !item.done && router.push(item.route as never)}
                disabled={item.done}
              >
                {item.done ? (
                  <CheckCircle size={18} color={colors.success} />
                ) : (
                  <ChevronRight size={18} color={colors.primary} />
                )}
                <Text style={[styles.onboardingText, { color: item.done ? colors.mutedForeground : colors.primary, textDecorationLine: item.done ? "line-through" : "none", fontWeight: item.done ? "400" : "600" }]}>
                  {item.label}
                </Text>
              </Pressable>
            ))}
          </View>
        )}

        {announcements.length > 0 && (
          <>
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: colors.foreground, marginBottom: 0 }]}>Объявления</Text>
              <Pressable onPress={() => router.push("/service/announcements" as never)}>
                <Text style={[styles.seeAll, { color: colors.primary }]}>Все</Text>
              </Pressable>
            </View>
            {announcements.slice(0, 3).map((ann) => (
              <Pressable
                key={ann.id}
                style={({ pressed }) => [styles.miniCard, { backgroundColor: colors.card, borderColor: colors.border, opacity: pressed ? 0.7 : 1 }]}
                onPress={() => router.push({ pathname: "/service/announcements", params: { openId: ann.id } } as never)}
              >
                <View style={styles.miniCardLeft}>
                  <Text style={[styles.miniCardTitle, { color: colors.foreground }]} numberOfLines={1}>{ann.title}</Text>
                  <View style={styles.miniCardMeta}>
                    <Text style={[styles.miniCardMetaText, { color: colors.mutedForeground }]}>{formatDate(ann.createdAt)}</Text>
                    {ann.commentCount > 0 && (
                      <Text style={[styles.miniCardMetaText, { color: colors.mutedForeground }]}>{ann.commentCount} комм.</Text>
                    )}
                  </View>
                </View>
              </Pressable>
            ))}
          </>
        )}

        {displayLeads.length > 0 && (
          <>
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: colors.foreground, marginBottom: 0 }]}>Последние лиды</Text>
              <Pressable onPress={() => router.push("/leads" as never)}>
                <Text style={[styles.seeAll, { color: colors.primary }]}>Все</Text>
              </Pressable>
            </View>
            {displayLeads.map((lead) => {
              const st = STATUS_MAP[lead.status] ?? { label: lead.status, color: colors.mutedForeground };
              return (
                <Pressable
                  key={lead.id}
                  style={({ pressed }) => [styles.miniCard, { backgroundColor: colors.card, borderColor: colors.border, opacity: pressed ? 0.7 : 1 }]}
                  onPress={() => router.push(`/leads/${lead.id}` as never)}
                >
                  <View style={styles.miniCardLeft}>
                    <Text style={[styles.miniCardTitle, { color: colors.foreground }]} numberOfLines={1}>{lead.fullName}</Text>
                    <View style={styles.miniCardMeta}>
                      {lead.city ? (
                        <>
                          <MapPin size={11} color={colors.mutedForeground} />
                          <Text style={[styles.miniCardMetaText, { color: colors.mutedForeground }]}>{lead.city}</Text>
                        </>
                      ) : null}
                      <Clock size={11} color={colors.mutedForeground} />
                      <Text style={[styles.miniCardMetaText, { color: colors.mutedForeground }]}>{formatDate(lead.createdAt)}</Text>
                    </View>
                  </View>
                  <View style={[styles.statusDot, { backgroundColor: st.color + "20" }]}>
                    <Text style={[styles.statusDotText, { color: st.color }]}>{st.label}</Text>
                  </View>
                </Pressable>
              );
            })}
          </>
        )}


        {user?.managerName ? (
          <View style={[styles.managerCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.managerLabel, { color: colors.mutedForeground }]}>Ваш менеджер</Text>
            <Text style={[styles.managerName, { color: colors.foreground }]}>{user.managerName}</Text>
          </View>
        ) : null}

        <View style={{ height: 32 }} />
      </Animated.View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  // Social Proof Banner
  spBanner: { paddingVertical: 14, paddingHorizontal: 16, alignItems: "center" },
  spBannerAmount: { fontSize: 26, fontWeight: "900" as const, letterSpacing: -0.5 },
  spBannerLabel: { fontSize: 12, fontWeight: "600" as const, marginTop: 2 },
  spBannerStats: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 6 },
  spBannerStat: { flexDirection: "row", alignItems: "center", gap: 4 },
  spBannerStatText: { fontSize: 12, fontWeight: "600" as const },
  spBannerDot: { width: 3, height: 3, borderRadius: 1.5 },
  // Social Proof Cards
  spCardsScroll: { marginBottom: 4 },
  spCardsContainer: { paddingHorizontal: 16, paddingBottom: 4, gap: 10 },
  spCard: { width: 220, borderRadius: 14, padding: 14, borderWidth: 1 },
  spCardHeader: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 12 },
  spAvatar: { width: 38, height: 38, borderRadius: 19, alignItems: "center", justifyContent: "center" },
  spAvatarText: { fontSize: 14, fontWeight: "800" as const },
  spCardNameBlock: { flex: 1 },
  spCardName: { fontSize: 13, fontWeight: "700" as const, marginBottom: 3 },
  spCardTierRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  spTierBadge: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
  spTierText: { fontSize: 10, fontWeight: "700" as const },
  spPartnerNum: { fontSize: 10 },
  spCardAmounts: { flexDirection: "row", gap: 10, marginBottom: 10 },
  spCardAmountBlock: { flex: 1 },
  spCardAmountLabel: { fontSize: 10, marginBottom: 2 },
  spCardAmountValue: { fontSize: 14, fontWeight: "800" as const },
  spCardDivider: { width: 1 },
  spCardFooter: { flexDirection: "row", justifyContent: "space-between" },
  spCardFooterItem: { flexDirection: "row", alignItems: "center", gap: 3 },
  spCardFooterText: { fontSize: 10 },
  content: { padding: 16 },
  welcomeCard: { borderRadius: 16, padding: 18, borderWidth: 1, marginBottom: 14 },
  welcomeRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  welcomeTextBlock: { flex: 1, marginRight: 12 },
  welcomeGreeting: { fontSize: 12, marginBottom: 2 },
  welcomeName: { fontSize: 22, fontWeight: "800" as const, letterSpacing: -0.3 },
  tierBadge: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20 },
  tierText: { fontSize: 11, fontWeight: "700" as const },
  partnerId: { fontSize: 12, marginTop: 6 },
  statsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 16 },
  statCard: { width: (width - 40) / 2, borderRadius: 14, padding: 14, borderWidth: 1 },
  statIcon: { width: 32, height: 32, borderRadius: 9, alignItems: "center", justifyContent: "center", marginBottom: 10 },
  statValue: { fontSize: 18, fontWeight: "800" as const, letterSpacing: -0.3 },
  statLabel: { fontSize: 11, marginTop: 2 },
  sectionTitle: { fontSize: 16, fontWeight: "700" as const, marginBottom: 10 },
  quickActionsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 14 },
  quickActionChip: { borderRadius: 14, padding: 12, borderWidth: 1, alignItems: "center", width: (width - 48) / 3 },
  quickActionIconWrap: { width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center", marginBottom: 8 },
  quickActionText: { fontSize: 11, fontWeight: "600" as const, textAlign: "center" as const },
  stepsCard: { borderRadius: 16, padding: 18, borderWidth: 1, marginBottom: 14 },
  stepsHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  stepsList: { marginTop: 14, gap: 12 },
  stepRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  stepNum: { width: 28, height: 28, borderRadius: 8, alignItems: "center", justifyContent: "center" },
  stepNumText: { fontSize: 13, fontWeight: "800" as const },
  stepText: { fontSize: 13, flex: 1, lineHeight: 18 },
  onboardingCard: { borderRadius: 16, padding: 18, borderWidth: 1, marginBottom: 14 },
  onboardingHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 },
  onboardingCount: { fontSize: 14, fontWeight: "700" as const },
  progressBar: { height: 4, borderRadius: 2, marginBottom: 14 },
  progressFill: { height: 4, borderRadius: 2 },
  onboardingRow: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 8 },
  onboardingText: { fontSize: 14 },
  sectionHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 10 },
  seeAll: { fontSize: 13, fontWeight: "600" as const },
  miniCard: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", borderRadius: 12, padding: 14, borderWidth: 1, marginBottom: 8 },
  miniCardLeft: { flex: 1, marginRight: 8 },
  miniCardTitle: { fontSize: 14, fontWeight: "600" as const, marginBottom: 3 },
  miniCardMeta: { flexDirection: "row", alignItems: "center", gap: 4 },
  miniCardMetaText: { fontSize: 11 },
  statusDot: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 },
  statusDotText: { fontSize: 11, fontWeight: "700" as const },
  unreadBadge: { width: 22, height: 22, borderRadius: 11, alignItems: "center", justifyContent: "center" },
  unreadText: { color: "#fff", fontSize: 11, fontWeight: "700" as const },
  managerCard: { borderRadius: 14, padding: 16, borderWidth: 1, marginTop: 6 },
  managerLabel: { fontSize: 12, marginBottom: 4 },
  managerName: { fontSize: 16, fontWeight: "700" as const },
});
