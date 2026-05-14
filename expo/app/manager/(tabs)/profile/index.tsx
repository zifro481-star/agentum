import React, { useCallback, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Alert,
} from "react-native";
import {
  User as UserIcon,
  Mail,
  Phone,
  MapPin,
  LogOut,
  ChevronRight,
  Edit3,
  Send as TelegramIcon,
  MessageCircle as MaxIcon,
  Briefcase,
  KeyRound,
  Link2,
  Copy as CopyIcon,
  Check,
  Calendar,
  Shield,
  Trash2,
} from "lucide-react-native";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import * as Clipboard from "expo-clipboard";
import { useTheme } from "@/hooks/useTheme";
import { useAuth } from "@/contexts/AuthContext";
import { DeleteAccountModal } from "@/components/DeleteAccountModal";
import { clearToken } from "@/services/api";

const PUBLIC_REGISTER_BASE = "https://agentum.club/register";

export default function ManagerProfileScreen() {
  const { colors } = useTheme();
  const { user, logout, isLoggingOut } = useAuth();
  const router = useRouter();
  const [copied, setCopied] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const handleLogout = useCallback(() => {
    Alert.alert("Выход", "Вы уверены, что хотите выйти?", [
      { text: "Отмена", style: "cancel" },
      { text: "Выйти", style: "destructive", onPress: () => logout() },
    ]);
  }, [logout]);

  const handleAccountDeleted = useCallback(async () => {
    setDeleteOpen(false);
    await clearToken();
    logout();
    router.replace("/login");
  }, [logout, router]);

  const refLink = user?.managerNumber != null
    ? `${PUBLIC_REGISTER_BASE}?manager=${user.managerNumber}`
    : null;

  const handleCopyRef = useCallback(async () => {
    if (!refLink) return;
    try {
      await Clipboard.setStringAsync(refLink);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (e) {
      Alert.alert("Ошибка", String(e));
    }
  }, [refLink]);

  const birthStr = (user?.birthDay || user?.birthMonth || user?.birthYear)
    ? [
        user?.birthDay,
        user?.birthMonth
          ? ["", "января", "февраля", "марта", "апреля", "мая", "июня", "июля", "августа", "сентября", "октября", "ноября", "декабря"][user.birthMonth]
          : null,
        user?.birthYear,
      ].filter(Boolean).join(" ")
    : null;

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={[styles.profileCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={styles.avatarRow}>
          {user?.avatarUrl ? (
            <Image source={{ uri: user.avatarUrl }} style={styles.avatar} contentFit="cover" />
          ) : (
            <View style={[styles.avatarPlaceholder, { backgroundColor: colors.primary + "20" }]}>
              <UserIcon size={32} color={colors.primary} />
            </View>
          )}
          <View style={styles.profileInfo}>
            <Text style={[styles.profileName, { color: colors.foreground }]} numberOfLines={1}>
              {user?.fullName ?? "—"}
            </Text>
            <Text style={[styles.profileRole, { color: colors.mutedForeground }]}>
              Менеджер № {user?.managerNumber ?? "—"}
            </Text>
            <View style={styles.roleBadge}>
              <Shield size={12} color={colors.primary} />
              <Text style={[styles.roleBadgeText, { color: colors.primary }]}>Менеджер</Text>
            </View>
          </View>
        </View>
      </View>

      {refLink && (
        <View style={[styles.refCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.refHeader}>
            <Link2 size={16} color={colors.primary} />
            <Text style={[styles.refTitle, { color: colors.foreground }]}>Ссылка для рекрута</Text>
          </View>
          <Text style={[styles.refSubtitle, { color: colors.mutedForeground }]}>
            Партнёры, зарегистрировавшиеся по этой ссылке, попадут под вас.
          </Text>
          <View style={[styles.refLinkBox, { backgroundColor: colors.muted, borderColor: colors.border }]}>
            <Text style={[styles.refLinkText, { color: colors.foreground }]} numberOfLines={1}>
              {refLink}
            </Text>
            <Pressable
              style={({ pressed }) => [
                styles.copyBtn,
                { backgroundColor: copied ? colors.success : colors.primary, opacity: pressed ? 0.7 : 1 },
              ]}
              onPress={handleCopyRef}
            >
              {copied ? <Check size={14} color="#fff" /> : <CopyIcon size={14} color="#fff" />}
              <Text style={styles.copyBtnText}>{copied ? "Скопировано" : "Копировать"}</Text>
            </Pressable>
          </View>
        </View>
      )}

      <View style={[styles.infoSection, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Text style={[styles.infoSectionTitle, { color: colors.foreground }]}>Контактные данные</Text>
        <View style={styles.infoRows}>
          <View style={styles.infoRow}>
            <Mail size={16} color={colors.mutedForeground} />
            <Text style={[styles.infoLabel, { color: colors.mutedForeground }]}>Email</Text>
            <Text style={[styles.infoValue, { color: colors.foreground }]}>{user?.email ?? "—"}</Text>
          </View>
          <View style={styles.infoRow}>
            <Phone size={16} color={colors.mutedForeground} />
            <Text style={[styles.infoLabel, { color: colors.mutedForeground }]}>Телефон</Text>
            <Text style={[styles.infoValue, { color: colors.foreground }]}>{user?.phone || "Не указан"}</Text>
          </View>
          {user?.city ? (
            <View style={styles.infoRow}>
              <MapPin size={16} color={colors.mutedForeground} />
              <Text style={[styles.infoLabel, { color: colors.mutedForeground }]}>Город</Text>
              <Text style={[styles.infoValue, { color: colors.foreground }]}>{user.city}</Text>
            </View>
          ) : null}
          {user?.specialization ? (
            <View style={styles.infoRow}>
              <Briefcase size={16} color={colors.mutedForeground} />
              <Text style={[styles.infoLabel, { color: colors.mutedForeground }]}>Специализация</Text>
              <Text style={[styles.infoValue, { color: colors.foreground }]}>{user.specialization}</Text>
            </View>
          ) : null}
          {user?.profession ? (
            <View style={styles.infoRow}>
              <Briefcase size={16} color={colors.mutedForeground} />
              <Text style={[styles.infoLabel, { color: colors.mutedForeground }]}>Профессия</Text>
              <Text style={[styles.infoValue, { color: colors.foreground }]}>{user.profession}</Text>
            </View>
          ) : null}
          {birthStr ? (
            <View style={styles.infoRow}>
              <Calendar size={16} color={colors.mutedForeground} />
              <Text style={[styles.infoLabel, { color: colors.mutedForeground }]}>Дата рождения</Text>
              <Text style={[styles.infoValue, { color: colors.foreground }]}>{birthStr}</Text>
            </View>
          ) : null}
        </View>
      </View>

      <View style={styles.menuSection}>
        <Pressable
          style={({ pressed }) => [
            styles.menuItem,
            { backgroundColor: colors.card, borderColor: colors.border, opacity: pressed ? 0.7 : 1 },
          ]}
          onPress={() => router.push("/profile/edit" as never)}
        >
          <Edit3 size={18} color={colors.foreground} />
          <Text style={[styles.menuLabel, { color: colors.foreground }]}>Редактировать профиль</Text>
          <ChevronRight size={16} color={colors.mutedForeground} />
        </Pressable>

        <Pressable
          style={({ pressed }) => [
            styles.menuItem,
            { backgroundColor: colors.card, borderColor: colors.border, opacity: pressed ? 0.7 : 1 },
          ]}
          onPress={() => router.push("/profile/change-password" as never)}
        >
          <KeyRound size={18} color={colors.foreground} />
          <Text style={[styles.menuLabel, { color: colors.foreground }]}>Сменить пароль</Text>
          <ChevronRight size={16} color={colors.mutedForeground} />
        </Pressable>

        <Pressable
          style={({ pressed }) => [
            styles.menuItem,
            { backgroundColor: colors.card, borderColor: colors.border, opacity: pressed ? 0.7 : 1 },
          ]}
          onPress={() => router.push("/profile/telegram" as never)}
        >
          <TelegramIcon size={18} color={colors.foreground} />
          <Text style={[styles.menuLabel, { color: colors.foreground }]}>Подключить Telegram</Text>
          <ChevronRight size={16} color={colors.mutedForeground} />
        </Pressable>

        <Pressable
          style={({ pressed }) => [
            styles.menuItem,
            { backgroundColor: colors.card, borderColor: colors.border, opacity: pressed ? 0.7 : 1 },
          ]}
          onPress={() => router.push("/profile/max" as never)}
        >
          <MaxIcon size={18} color="#5B6AED" />
          <Text style={[styles.menuLabel, { color: colors.foreground }]}>Подключить MAX</Text>
          <ChevronRight size={16} color={colors.mutedForeground} />
        </Pressable>
      </View>

      <Pressable
        style={({ pressed }) => [
          styles.logoutButton,
          {
            backgroundColor: colors.destructive + "15",
            borderColor: colors.destructive + "30",
            opacity: pressed ? 0.7 : 1,
          },
        ]}
        onPress={handleLogout}
        disabled={isLoggingOut}
      >
        <LogOut size={18} color={colors.destructive} />
        <Text style={[styles.logoutText, { color: colors.destructive }]}>
          {isLoggingOut ? "Выход..." : "Выйти из аккаунта"}
        </Text>
      </Pressable>

      <View
        style={[
          styles.dangerZone,
          { borderColor: colors.destructive + "40", backgroundColor: colors.destructive + "08" },
        ]}
      >
        <Text style={[styles.dangerTitle, { color: colors.destructive }]}>Опасная зона</Text>
        <Text style={[styles.dangerDesc, { color: colors.mutedForeground }]}>
          Безвозвратное удаление профиля и связанных данных. Действие нельзя отменить.
        </Text>
        <Pressable
          style={({ pressed }) => [
            styles.deleteBtn,
            { backgroundColor: colors.destructive, opacity: pressed ? 0.8 : 1 },
          ]}
          onPress={() => setDeleteOpen(true)}
        >
          <Trash2 size={16} color="#fff" />
          <Text style={styles.deleteBtnText}>Удалить аккаунт</Text>
        </Pressable>
      </View>

      <DeleteAccountModal
        visible={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onDeleted={handleAccountDeleted}
      />

      <View style={{ height: 24 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 16, paddingBottom: 40 },
  profileCard: { borderRadius: 16, padding: 20, borderWidth: 1, marginBottom: 12 },
  avatarRow: { flexDirection: "row", alignItems: "center", gap: 16 },
  avatar: { width: 72, height: 72, borderRadius: 36 },
  avatarPlaceholder: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  profileInfo: { flex: 1 },
  profileName: { fontSize: 20, fontWeight: "800" as const, marginBottom: 2 },
  profileRole: { fontSize: 13, marginBottom: 8 },
  roleBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
    backgroundColor: "#3b82f615",
    alignSelf: "flex-start",
  },
  roleBadgeText: { fontSize: 11, fontWeight: "700" as const },
  refCard: { borderRadius: 14, padding: 16, borderWidth: 1, marginBottom: 12 },
  refHeader: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 6 },
  refTitle: { fontSize: 15, fontWeight: "700" as const },
  refSubtitle: { fontSize: 12, marginBottom: 12, lineHeight: 16 },
  refLinkBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderRadius: 10,
    borderWidth: 1,
    paddingLeft: 12,
    paddingRight: 6,
    paddingVertical: 6,
  },
  refLinkText: { flex: 1, fontSize: 13 },
  copyBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
  },
  copyBtnText: { color: "#fff", fontSize: 12, fontWeight: "700" as const },
  infoSection: { borderRadius: 14, padding: 16, borderWidth: 1, marginBottom: 12 },
  infoSectionTitle: { fontSize: 15, fontWeight: "700" as const, marginBottom: 12 },
  infoRows: { gap: 12 },
  infoRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  infoLabel: { fontSize: 12, width: 90 },
  infoValue: { fontSize: 14, flex: 1 },
  menuSection: { gap: 8, marginBottom: 16 },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
  },
  menuLabel: { flex: 1, fontSize: 15, fontWeight: "600" as const },
  logoutButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
  },
  logoutText: { fontSize: 15, fontWeight: "700" as const },
  dangerZone: {
    marginTop: 18,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
  },
  dangerTitle: { fontSize: 14, fontWeight: "800" as const, marginBottom: 6 },
  dangerDesc: { fontSize: 12, lineHeight: 18, marginBottom: 14 },
  deleteBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderRadius: 12,
    paddingVertical: 12,
  },
  deleteBtnText: { color: "#fff", fontSize: 14, fontWeight: "700" as const },
});
