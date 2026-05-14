import React, { useState, useCallback, useRef, useEffect } from "react";
import {
  Modal,
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { AlertTriangle, X } from "lucide-react-native";
import { useMutation } from "@tanstack/react-query";
import { useTheme } from "@/hooks/useTheme";
import { profileApi } from "@/services/api";

const CONFIRM_WORD = "УДАЛИТЬ";

interface Props {
  visible: boolean;
  onClose: () => void;
  onDeleted: () => void;
}

export function DeleteAccountModal({ visible, onClose, onDeleted }: Props) {
  const { colors } = useTheme();
  const [text, setText] = useState("");
  const inputRef = useRef<TextInput>(null);

  const deleteMutation = useMutation({
    mutationFn: () => profileApi.deleteAccount(),
    onSuccess: () => {
      setText("");
      onDeleted();
    },
    onError: (err: Error & { statusCode?: number }) => {
      const code = err.statusCode;
      if (code === 403) {
        Alert.alert("Удаление недоступно", err.message || "Свяжитесь с поддержкой для удаления аккаунта.");
      } else if (code === 401 || code === 404) {
        // Токен уже невалиден или юзер удалён — всё равно logout
        setText("");
        onDeleted();
      } else {
        Alert.alert("Ошибка", "Не удалось удалить аккаунт. Попробуйте позже.");
      }
    },
  });

  useEffect(() => {
    if (visible) {
      setText("");
      const t = setTimeout(() => inputRef.current?.focus(), 250);
      return () => clearTimeout(t);
    }
  }, [visible]);

  const isMatch = text === CONFIRM_WORD;
  const isDeleting = deleteMutation.isPending;
  const canConfirm = isMatch && !isDeleting;

  const handleClose = useCallback(() => {
    if (isDeleting) return;
    setText("");
    onClose();
  }, [isDeleting, onClose]);

  const handleConfirm = useCallback(() => {
    if (!canConfirm) return;
    deleteMutation.mutate();
  }, [canConfirm, deleteMutation]);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={handleClose}
      statusBarTranslucent
    >
      <KeyboardAvoidingView
        style={[styles.overlay, { backgroundColor: colors.overlay }]}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <View
          style={[
            styles.modal,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <View style={styles.header}>
            <View style={[styles.iconWrap, { backgroundColor: colors.destructive + "20" }]}>
              <AlertTriangle size={22} color={colors.destructive} />
            </View>
            <Text style={[styles.title, { color: colors.foreground }]}>Удалить аккаунт</Text>
            {!isDeleting && (
              <Pressable hitSlop={8} onPress={handleClose} style={styles.closeBtn}>
                <X size={20} color={colors.mutedForeground} />
              </Pressable>
            )}
          </View>

          <Text style={[styles.body, { color: colors.mutedForeground }]}>
            Это действие необратимо. Будут удалены ваш профиль, история лидов, диалоги с менеджером,
            история выплат и другие связанные данные.
          </Text>

          <Text style={[styles.body, { color: colors.foreground, marginTop: 10 }]}>
            Для подтверждения введите слово{" "}
            <Text style={{ fontWeight: "800", color: colors.destructive }}>{CONFIRM_WORD}</Text>{" "}
            в поле ниже:
          </Text>

          <TextInput
            ref={inputRef}
            style={[
              styles.input,
              {
                backgroundColor: colors.inputBackground,
                borderColor: isMatch ? colors.destructive : colors.inputBorder,
                color: colors.foreground,
              },
            ]}
            placeholder={CONFIRM_WORD}
            placeholderTextColor={colors.mutedForeground}
            value={text}
            onChangeText={setText}
            autoCapitalize="characters"
            autoCorrect={false}
            editable={!isDeleting}
            testID="delete-account-confirm-input"
          />

          <View style={styles.actions}>
            <Pressable
              style={({ pressed }) => [
                styles.btn,
                styles.cancelBtn,
                {
                  backgroundColor: colors.muted,
                  borderColor: colors.border,
                  opacity: pressed || isDeleting ? 0.6 : 1,
                },
              ]}
              onPress={handleClose}
              disabled={isDeleting}
            >
              <Text style={[styles.btnText, { color: colors.foreground }]}>Отмена</Text>
            </Pressable>
            <Pressable
              style={({ pressed }) => [
                styles.btn,
                styles.deleteBtn,
                {
                  backgroundColor: canConfirm ? colors.destructive : colors.destructive + "55",
                  opacity: pressed && canConfirm ? 0.85 : 1,
                },
              ]}
              onPress={handleConfirm}
              disabled={!canConfirm}
              testID="delete-account-confirm-btn"
            >
              {isDeleting ? (
                <View style={styles.btnContent}>
                  <ActivityIndicator size="small" color="#fff" />
                  <Text style={[styles.btnText, { color: "#fff", marginLeft: 8 }]}>Удаление…</Text>
                </View>
              ) : (
                <Text style={[styles.btnText, { color: "#fff" }]}>Удалить навсегда</Text>
              )}
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
  },
  modal: {
    width: "100%" as const,
    maxWidth: 420,
    borderRadius: 18,
    borderWidth: 1,
    padding: 22,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 14,
  },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  title: { flex: 1, fontSize: 18, fontWeight: "800" as const },
  closeBtn: { padding: 4 },
  body: { fontSize: 14, lineHeight: 20 },
  input: {
    marginTop: 14,
    height: 48,
    borderRadius: 12,
    borderWidth: 1.5,
    paddingHorizontal: 14,
    fontSize: 16,
    fontWeight: "700" as const,
    letterSpacing: 1,
    textAlign: "center" as const,
  },
  actions: {
    flexDirection: "row",
    gap: 10,
    marginTop: 18,
  },
  btn: {
    flex: 1,
    height: 48,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 12,
  },
  cancelBtn: { borderWidth: 1 },
  deleteBtn: {},
  btnContent: { flexDirection: "row", alignItems: "center" },
  btnText: { fontSize: 14, fontWeight: "700" as const },
});
