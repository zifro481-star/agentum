import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ActivityIndicator,
  Alert,
  Linking,
} from "react-native";
import { Stack } from "expo-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { MessageCircle, Link2, Unlink, RefreshCw, ExternalLink, CheckCircle } from "lucide-react-native";
import { useTheme } from "@/hooks/useTheme";
import { maxApi } from "@/services/api";

const MAX_COLOR = "#5B6AED";

export default function MaxScreen() {
  const { colors } = useTheme();
  const queryClient = useQueryClient();
  const [deepLink, setDeepLink] = useState<string | null>(null);

  const { data: status, isLoading } = useQuery({
    queryKey: ["max-status"],
    queryFn: maxApi.status,
    staleTime: 10000,
  });

  const linkMutation = useMutation({
    mutationFn: maxApi.link,
    onSuccess: (data) => {
      setDeepLink(data.deepLink);
    },
    onError: (err: Error) => {
      Alert.alert("Ошибка", err.message || "Не удалось создать ссылку");
    },
  });

  const unlinkMutation = useMutation({
    mutationFn: maxApi.unlink,
    onSuccess: () => {
      setDeepLink(null);
      void queryClient.invalidateQueries({ queryKey: ["max-status"] });
    },
    onError: (err: Error) => {
      Alert.alert("Ошибка", err.message || "Не удалось отвязать");
    },
  });

  const handleLink = () => {
    linkMutation.mutate();
  };

  const handleOpenMax = () => {
    if (deepLink) {
      Linking.openURL(deepLink).catch(() => {
        Alert.alert("Ошибка", "Не удалось открыть MAX. Установлен ли мессенджер?");
      });
    }
  };

  const handleRefresh = () => {
    void queryClient.invalidateQueries({ queryKey: ["max-status"] });
  };

  const handleUnlink = () => {
    Alert.alert("Отключить MAX", "Уведомления в MAX перестанут приходить. Продолжить?", [
      { text: "Отмена", style: "cancel" },
      { text: "Отключить", style: "destructive", onPress: () => unlinkMutation.mutate() },
    ]);
  };

  if (isLoading) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <Stack.Screen options={{ title: "MAX" }} />
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={MAX_COLOR} />
        </View>
      </View>
    );
  }

  const connected = status?.connected === true;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Stack.Screen options={{ title: "MAX" }} />
      <View style={styles.content}>
        {/* Icon */}
        <View style={styles.iconBlock}>
          <View style={[styles.iconCircle, { backgroundColor: MAX_COLOR + "15" }]}>
            <MessageCircle size={40} color={MAX_COLOR} />
          </View>
        </View>

        {connected ? (
          /* Connected state */
          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.statusRow}>
              <CheckCircle size={20} color="#22c55e" />
              <Text style={[styles.statusText, { color: "#22c55e" }]}>Подключён</Text>
            </View>

            {status?.maxUsername ? (
              <Text style={[styles.username, { color: colors.foreground }]}>
                @{status.maxUsername}
              </Text>
            ) : null}
            {status?.maxFirstName ? (
              <Text style={[styles.firstName, { color: colors.mutedForeground }]}>
                {status.maxFirstName}
              </Text>
            ) : null}

            <Text style={[styles.hint, { color: colors.mutedForeground }]}>
              Уведомления приходят в MAX, если Telegram не подключён
            </Text>

            <Pressable
              style={({ pressed }) => [
                styles.button,
                { backgroundColor: colors.destructive + "15", borderColor: colors.destructive + "30", opacity: pressed ? 0.7 : 1 },
              ]}
              onPress={handleUnlink}
              disabled={unlinkMutation.isPending}
            >
              {unlinkMutation.isPending ? (
                <ActivityIndicator size="small" color={colors.destructive} />
              ) : (
                <Unlink size={16} color={colors.destructive} />
              )}
              <Text style={[styles.buttonText, { color: colors.destructive }]}>Отключить</Text>
            </Pressable>
          </View>
        ) : (
          /* Not connected state */
          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.cardTitle, { color: colors.foreground }]}>
              Подключите MAX
            </Text>
            <Text style={[styles.cardDesc, { color: colors.mutedForeground }]}>
              Получайте уведомления о новых лидах, сообщениях и выплатах прямо в мессенджер MAX
            </Text>

            {!deepLink ? (
              <Pressable
                style={({ pressed }) => [
                  styles.button,
                  { backgroundColor: MAX_COLOR, opacity: pressed ? 0.8 : 1 },
                ]}
                onPress={handleLink}
                disabled={linkMutation.isPending}
              >
                {linkMutation.isPending ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <Link2 size={16} color="#fff" />
                )}
                <Text style={[styles.buttonText, { color: "#fff" }]}>Подключить MAX</Text>
              </Pressable>
            ) : (
              <>
                <Pressable
                  style={({ pressed }) => [
                    styles.button,
                    { backgroundColor: MAX_COLOR, opacity: pressed ? 0.8 : 1 },
                  ]}
                  onPress={handleOpenMax}
                >
                  <ExternalLink size={16} color="#fff" />
                  <Text style={[styles.buttonText, { color: "#fff" }]}>Открыть MAX</Text>
                </Pressable>

                <Text style={[styles.linkHint, { color: colors.mutedForeground }]}>
                  Ссылка действует 15 мин. После привязки нажмите «Обновить статус»
                </Text>

                <Pressable
                  style={({ pressed }) => [
                    styles.button,
                    { backgroundColor: colors.muted, opacity: pressed ? 0.7 : 1 },
                  ]}
                  onPress={handleRefresh}
                >
                  <RefreshCw size={16} color={colors.foreground} />
                  <Text style={[styles.buttonText, { color: colors.foreground }]}>Обновить статус</Text>
                </Pressable>
              </>
            )}
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  centered: { flex: 1, alignItems: "center", justifyContent: "center" },
  content: { padding: 16 },
  iconBlock: { alignItems: "center", marginVertical: 24 },
  iconCircle: { width: 80, height: 80, borderRadius: 40, alignItems: "center", justifyContent: "center" },
  card: { borderRadius: 16, padding: 20, borderWidth: 1 },
  statusRow: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 8 },
  statusText: { fontSize: 16, fontWeight: "700" as const },
  username: { fontSize: 18, fontWeight: "800" as const, marginBottom: 2 },
  firstName: { fontSize: 14, marginBottom: 12 },
  hint: { fontSize: 12, lineHeight: 18, marginBottom: 16 },
  cardTitle: { fontSize: 18, fontWeight: "800" as const, marginBottom: 8 },
  cardDesc: { fontSize: 14, lineHeight: 20, marginBottom: 20 },
  button: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: "transparent",
    marginBottom: 10,
  },
  buttonText: { fontSize: 15, fontWeight: "700" as const },
  linkHint: { fontSize: 12, textAlign: "center" as const, marginBottom: 12, lineHeight: 18 },
});
