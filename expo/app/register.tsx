import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  Pressable,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
  Modal,
} from "react-native";
import { useRouter, Stack } from "expo-router";
import { User, Mail, Phone, Lock, Eye, EyeOff, Check, ArrowLeft, X } from "lucide-react-native";
import { useTheme } from "@/hooks/useTheme";

const OFFER_TEXT = `Публичная оферта

Настоящая публичная оферта (далее — «Оферта») определяет условия использования платформы Агентум Про (далее — «Платформа»).

1. Общие положения

1.1. Платформа предоставляет сервис для координации работы юридических партнёров, управления лидами и автоматизации коммуникаций.

1.2. Регистрируясь на Платформе, Пользователь принимает условия настоящей Оферты в полном объёме.

2. Предмет оферты

2.1. Компания предоставляет Пользователю доступ к функциональности Платформы в соответствии с выбранным тарифным планом.

2.2. Перечень доступных функций определяется ролью Пользователя в системе.

3. Условия использования

3.1. Пользователь обязуется использовать Платформу исключительно в законных целях.

3.2. Пользователь несёт ответственность за сохранность своих учётных данных.

Дата публикации: 1 января 2026 г.`;

const PRIVACY_TEXT = `Политика конфиденциальности

1. Общие положения

Настоящая Политика конфиденциальности определяет порядок обработки и защиты персональных данных пользователей платформы Агентум Про (далее — «Платформа»), принадлежащей ООО «Федеральная экспертная служба».

2. Сбор информации

Платформа собирает следующие данные:
- ФИО, email, номер телефона — при регистрации
- Город, профессия, дата рождения — при заполнении профиля
- Данные о привлечённых клиентах — при создании лидов
- Техническая информация — IP-адрес, тип устройства, версия ОС

3. Использование информации

Собранные данные используются для:
- Предоставления доступа к функциям Платформы
- Начисления и выплаты вознаграждений
- Связи с пользователем по вопросам сотрудничества
- Улучшения качества сервиса
- Отправки уведомлений о событиях на Платформе

4. Защита данных

Платформа применяет технические и организационные меры для защиты персональных данных от несанкционированного доступа, изменения, раскрытия или уничтожения.

5. Передача данных третьим лицам

Персональные данные не передаются третьим лицам, за исключением случаев, предусмотренных законодательством РФ, а также в рамках исполнения обязательств по партнёрскому соглашению.

6. Хранение данных

Персональные данные хранятся в течение всего срока действия партнёрского соглашения и в течение 3 (трёх) лет после его прекращения.

7. Права пользователя

Пользователь вправе:
- Запросить информацию о своих персональных данных
- Потребовать исправления неточных данных
- Потребовать удаления своих данных
- Отозвать согласие на обработку данных

Для реализации своих прав пользователь может обратиться по email: support@agentum.club

8. Изменения политики

Платформа оставляет за собой право вносить изменения в настоящую Политику. Актуальная версия всегда доступна в приложении.

Дата публикации: 1 января 2026 г.
ООО «Федеральная экспертная служба»`;

const CONSENT_TEXT = `Согласие на обработку персональных данных

Регистрируясь на Платформе, Пользователь даёт своё согласие на обработку персональных данных в соответствии с Федеральным законом от 27.07.2006 №152-ФЗ «О персональных данных».

Перечень собираемых данных:
- Фамилия, имя, отчество
- Адрес электронной почты
- Номер телефона
- Город проживания
- Сведения о профессиональной деятельности

Цели обработки:
- Предоставление доступа к функциям Платформы
- Связь с пользователем по вопросам предоставления услуг
- Статистический анализ использования Платформы

Срок действия: Согласие действует с момента его предоставления и до момента отзыва путём направления письменного уведомления.

Дата публикации: 1 января 2026 г.`;
import { useAuth } from "@/contexts/AuthContext";

export default function RegisterScreen() {
  const { colors } = useTheme();
  const { register, isRegistering, registerError } = useAuth();
  const router = useRouter();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [acceptOffer, setAcceptOffer] = useState(false);
  const [acceptPD, setAcceptPD] = useState(false);
  const [managerCode, setManagerCode] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);
  const [docModal, setDocModal] = useState<"offer" | "consent" | "privacy" | null>(null);

  const handleRegister = useCallback(async () => {
    setLocalError(null);

    if (!fullName.trim()) { setLocalError("Введите ФИО"); return; }
    if (!email.trim()) { setLocalError("Введите email"); return; }
    if (!phone.trim()) { setLocalError("Введите телефон"); return; }
    if (password.length < 6) { setLocalError("Пароль минимум 6 символов"); return; }
    if (password !== confirmPassword) { setLocalError("Пароли не совпадают"); return; }
    if (!acceptOffer) { setLocalError("Примите условия оферты"); return; }
    if (!acceptPD) { setLocalError("Дайте согласие на обработку ПД"); return; }

    try {
      const consents: string[] = [];
      if (acceptOffer) consents.push("offer");
      if (acceptPD) consents.push("personal_data");

      await register({
        fullName: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        password,
        consents,
        ...(managerCode.trim() ? { managerCode: managerCode.trim() } : {}),
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Ошибка регистрации";
      setLocalError(message);
    }
  }, [fullName, email, phone, password, confirmPassword, acceptOffer, acceptPD, register]);

  const error = localError || registerError;

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.background }]}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <Stack.Screen
        options={{
          headerShown: true,
          title: "Регистрация",
          headerStyle: { backgroundColor: colors.background },
          headerTintColor: colors.foreground,
          headerShadowVisible: false,
          headerLeft: () => (
            <Pressable onPress={() => router.back()} hitSlop={12}>
              <ArrowLeft size={22} color={colors.foreground} />
            </Pressable>
          ),
        }}
      />
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {error ? (
          <View style={[styles.errorBanner, { backgroundColor: colors.destructive + "15", borderColor: colors.destructive + "30" }]}>
            <Text style={[styles.errorText, { color: colors.destructive }]}>{error}</Text>
          </View>
        ) : null}

        <View style={styles.inputGroup}>
          <Text style={[styles.inputLabel, { color: colors.foreground }]}>ФИО</Text>
          <View style={[styles.inputContainer, { backgroundColor: colors.inputBackground, borderColor: colors.inputBorder }]}>
            <User size={18} color={colors.mutedForeground} />
            <TextInput
              style={[styles.input, { color: colors.foreground }]}
              placeholder="Иванов Иван Иванович"
              placeholderTextColor={colors.mutedForeground}
              value={fullName}
              onChangeText={setFullName}
              testID="register-fullname"
            />
          </View>
        </View>

        <View style={styles.inputGroup}>
          <Text style={[styles.inputLabel, { color: colors.foreground }]}>Email</Text>
          <View style={[styles.inputContainer, { backgroundColor: colors.inputBackground, borderColor: colors.inputBorder }]}>
            <Mail size={18} color={colors.mutedForeground} />
            <TextInput
              style={[styles.input, { color: colors.foreground }]}
              placeholder="partner@example.com"
              placeholderTextColor={colors.mutedForeground}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              value={email}
              onChangeText={setEmail}
              testID="register-email"
            />
          </View>
        </View>

        <View style={styles.inputGroup}>
          <Text style={[styles.inputLabel, { color: colors.foreground }]}>Телефон</Text>
          <View style={[styles.inputContainer, { backgroundColor: colors.inputBackground, borderColor: colors.inputBorder }]}>
            <Phone size={18} color={colors.mutedForeground} />
            <TextInput
              style={[styles.input, { color: colors.foreground }]}
              placeholder="+7 (999) 123-45-67"
              placeholderTextColor={colors.mutedForeground}
              keyboardType="phone-pad"
              value={phone}
              onChangeText={setPhone}
              testID="register-phone"
            />
          </View>
        </View>

        <View style={styles.inputGroup}>
          <Text style={[styles.inputLabel, { color: colors.foreground }]}>Пароль</Text>
          <View style={[styles.inputContainer, { backgroundColor: colors.inputBackground, borderColor: colors.inputBorder }]}>
            <Lock size={18} color={colors.mutedForeground} />
            <TextInput
              style={[styles.input, { color: colors.foreground }]}
              placeholder="Минимум 6 символов"
              placeholderTextColor={colors.mutedForeground}
              secureTextEntry={!showPassword}
              value={password}
              onChangeText={setPassword}
              testID="register-password"
            />
            <Pressable onPress={() => setShowPassword(!showPassword)} hitSlop={8}>
              {showPassword ? (
                <EyeOff size={18} color={colors.mutedForeground} />
              ) : (
                <Eye size={18} color={colors.mutedForeground} />
              )}
            </Pressable>
          </View>
        </View>

        <View style={styles.inputGroup}>
          <Text style={[styles.inputLabel, { color: colors.foreground }]}>Подтверждение пароля</Text>
          <View style={[styles.inputContainer, { backgroundColor: colors.inputBackground, borderColor: colors.inputBorder }]}>
            <Lock size={18} color={colors.mutedForeground} />
            <TextInput
              style={[styles.input, { color: colors.foreground }]}
              placeholder="Повторите пароль"
              placeholderTextColor={colors.mutedForeground}
              secureTextEntry={!showPassword}
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              testID="register-confirm-password"
            />
          </View>
        </View>

        <View style={styles.inputGroup}>
          <Text style={[styles.inputLabel, { color: colors.foreground }]}>Код менеджера</Text>
          <View style={[styles.inputContainer, { backgroundColor: colors.inputBackground, borderColor: colors.inputBorder }]}>
            <Text style={{ fontSize: 18, color: colors.mutedForeground, fontWeight: "600" }}>№</Text>
            <TextInput
              style={[styles.input, { color: colors.foreground }]}
              placeholder="Например: 100"
              placeholderTextColor={colors.mutedForeground}
              keyboardType="numeric"
              value={managerCode}
              onChangeText={setManagerCode}
            />
          </View>
          <Text style={[styles.inputHint, { color: colors.mutedForeground }]}>
            Если менеджер дал вам свой номер — введите его
          </Text>
        </View>

        <View style={styles.checkboxGroup}>
          <Pressable
            style={styles.checkboxRow}
            onPress={() => setAcceptOffer(!acceptOffer)}
          >
            <View
              style={[
                styles.checkbox,
                {
                  backgroundColor: acceptOffer ? colors.primary : "transparent",
                  borderColor: acceptOffer ? colors.primary : colors.inputBorder,
                },
              ]}
            >
              {acceptOffer && <Check size={14} color="#fff" />}
            </View>
            <View style={styles.checkboxLabelWrap}>
              <Text style={[styles.checkboxLabel, { color: colors.foreground }]}>
                Принимаю условия{" "}
              </Text>
              <Pressable onPress={() => setDocModal("offer")} hitSlop={4}>
                <Text style={[styles.docLink, { color: colors.primary }]}>оферты</Text>
              </Pressable>
            </View>
          </Pressable>

          <Pressable
            style={styles.checkboxRow}
            onPress={() => setAcceptPD(!acceptPD)}
          >
            <View
              style={[
                styles.checkbox,
                {
                  backgroundColor: acceptPD ? colors.primary : "transparent",
                  borderColor: acceptPD ? colors.primary : colors.inputBorder,
                },
              ]}
            >
              {acceptPD && <Check size={14} color="#fff" />}
            </View>
            <View style={styles.checkboxLabelWrap}>
              <Text style={[styles.checkboxLabel, { color: colors.foreground }]}>
                Согласие на обработку{" "}
              </Text>
              <Pressable onPress={() => setDocModal("consent")} hitSlop={4}>
                <Text style={[styles.docLink, { color: colors.primary }]}>персональных данных</Text>
              </Pressable>
            </View>
          </Pressable>

          <Pressable onPress={() => setDocModal("privacy")} style={styles.privacyLink}>
            <Text style={[styles.docLink, { color: colors.primary }]}>Политика конфиденциальности</Text>
          </Pressable>
        </View>

        <Pressable
          style={({ pressed }) => [
            styles.registerButton,
            {
              backgroundColor: colors.primary,
              opacity: pressed || isRegistering ? 0.8 : 1,
            },
          ]}
          onPress={() => void handleRegister()}
          disabled={isRegistering}
          testID="register-submit"
        >
          {isRegistering ? (
            <ActivityIndicator color="#fff" size="small" />
          ) : (
            <Text style={styles.registerButtonText}>Создать аккаунт</Text>
          )}
        </Pressable>

        <View style={styles.loginRow}>
          <Text style={[styles.loginHint, { color: colors.mutedForeground }]}>
            Уже есть аккаунт?
          </Text>
          <Pressable onPress={() => router.back()}>
            <Text style={[styles.loginLink, { color: colors.primary }]}>Войти</Text>
          </Pressable>
        </View>
      </ScrollView>

      <Modal visible={docModal !== null} animationType="slide" transparent>
        <View style={[styles.modalOverlay, { backgroundColor: "rgba(0,0,0,0.5)" }]}>
          <View style={[styles.modalContent, { backgroundColor: colors.background }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.foreground }]}>
                {docModal === "offer" ? "Публичная оферта" : docModal === "privacy" ? "Политика конфиденциальности" : "Согласие на обработку ПД"}
              </Text>
              <Pressable onPress={() => setDocModal(null)} hitSlop={12}>
                <X size={22} color={colors.foreground} />
              </Pressable>
            </View>
            <ScrollView style={styles.modalScroll} showsVerticalScrollIndicator={false}>
              <Text style={[styles.modalText, { color: colors.foreground }]}>
                {docModal === "offer" ? OFFER_TEXT : docModal === "privacy" ? PRIVACY_TEXT : CONSENT_TEXT}
              </Text>
            </ScrollView>
            <Pressable
              style={({ pressed }) => [styles.modalCloseBtn, { backgroundColor: colors.primary, opacity: pressed ? 0.8 : 1 }]}
              onPress={() => setDocModal(null)}
            >
              <Text style={styles.modalCloseBtnText}>Закрыть</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    padding: 24,
    paddingBottom: 40,
    gap: 16,
  },
  errorBanner: {
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
  },
  errorText: {
    fontSize: 13,
    fontWeight: "600" as const,
    textAlign: "center",
  },
  inputGroup: {
    gap: 6,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: "600" as const,
    marginLeft: 2,
  },
  inputHint: {
    fontSize: 12,
    marginLeft: 2,
    marginTop: 2,
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    height: 50,
    gap: 10,
  },
  input: {
    flex: 1,
    fontSize: 15,
    height: "100%" as unknown as number,
  },
  checkboxGroup: {
    gap: 12,
    marginTop: 4,
  },
  checkboxRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  checkboxLabel: {
    fontSize: 14,
  },
  checkboxLabelWrap: {
    flexDirection: "row" as const,
    flexWrap: "wrap" as const,
    flex: 1,
    alignItems: "center" as const,
  },
  docLink: {
    fontSize: 14,
    fontWeight: "600" as const,
    textDecorationLine: "underline" as const,
  },
  privacyLink: {
    alignItems: "center" as const,
    marginTop: 4,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: "flex-end" as const,
  },
  modalContent: {
    maxHeight: "85%" as unknown as number,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    paddingBottom: 30,
  },
  modalHeader: {
    flexDirection: "row" as const,
    justifyContent: "space-between" as const,
    alignItems: "center" as const,
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "800" as const,
    flex: 1,
  },
  modalScroll: {
    marginBottom: 16,
  },
  modalText: {
    fontSize: 14,
    lineHeight: 22,
  },
  modalCloseBtn: {
    height: 48,
    borderRadius: 14,
    alignItems: "center" as const,
    justifyContent: "center" as const,
  },
  modalCloseBtnText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "700" as const,
  },
  registerButton: {
    height: 52,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 8,
  },
  registerButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "800" as const,
  },
  loginRow: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 6,
    marginTop: 4,
  },
  loginHint: {
    fontSize: 14,
  },
  loginLink: {
    fontSize: 14,
    fontWeight: "700" as const,
  },
});
