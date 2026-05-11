import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  ScrollView,
} from "react-native";
import { Stack } from "expo-router";
import {
  BookOpen,
  ChevronRight,
  ArrowLeft,
  Users,
} from "lucide-react-native";
import { useTheme } from "@/hooks/useTheme";

interface Section {
  type: "heading" | "text" | "list";
  content: string;
  items?: string[];
}

interface LocalModule {
  id: string;
  title: string;
  description: string;
  icon: string;
  color: string;
  sections: Section[];
}

const MODULES: { id: string; title: string; description: string; icon: string; color: string; modules: LocalModule[] }[] = [
  {
    id: "platform",
    title: "Знакомство с платформой",
    description: "Узнайте, как работает Агентум Про",
    icon: "book",
    color: "#22c55e",
    modules: [
      {
        id: "p1",
        title: "Что такое Агентум Про",
        description: "Обзор платформы и её возможностей",
        icon: "book",
        color: "#3b82f6",
        sections: [
          { type: "heading", content: "О платформе" },
          { type: "text", content: "Агентум Про — это партнёрская сеть для привлечения клиентов на процедуру банкротства физических лиц. Вы находите людей с проблемными долгами, передаёте их контакт в систему, а профессиональные юристы берут дело в работу." },
          { type: "heading", content: "Как это работает" },
          { type: "list", content: "", items: [
            "Вы регистрируетесь как партнёр и получаете персональный кабинет",
            "Находите человека с долгами от 300 000 ₽",
            "Передаёте его контакт через кнопку «Передать доверителя»",
            "Менеджер связывается с клиентом и ведёт дело",
            "Когда клиент заключает договор — вы получаете вознаграждение",
          ]},
          { type: "heading", content: "Ваш кабинет" },
          { type: "text", content: "В кабинете вы видите: статусы всех переданных доверителей, историю начислений, реферальную ссылку, обучающие материалы и чат с менеджером." },
        ],
      },
      {
        id: "p2",
        title: "Как передать доверителя",
        description: "Пошаговая инструкция по созданию лида",
        icon: "book",
        color: "#8b5cf6",
        sections: [
          { type: "heading", content: "Шаг 1: Найдите человека с долгами" },
          { type: "text", content: "Ваша задача — найти человека, у которого есть проблемы с долгами. Это могут быть кредиты, микрозаймы, просрочки, звонки коллекторов. Сумма долга должна быть от 300 000 ₽." },
          { type: "heading", content: "Шаг 2: Заполните форму" },
          { type: "text", content: "Нажмите «Передать доверителя» на главном экране. Заполните ФИО и телефон клиента. Добавьте город и комментарий — это поможет менеджеру." },
          { type: "heading", content: "Шаг 3: Отслеживайте статус" },
          { type: "text", content: "После передачи доверитель появится в разделе «Лиды». Вы увидите текущий статус: Новый → Контакт → Квалиф. → Предложение → Переговоры → Выигран." },
          { type: "heading", content: "Шаг 4: Получите вознаграждение" },
          { type: "text", content: "Когда клиент заключает договор (статус «Выигран»), начисление автоматически появляется в разделе «Финансы»." },
        ],
      },
      {
        id: "p3",
        title: "Реферальная программа",
        description: "Как приглашать партнёров и получать бонусы",
        icon: "book",
        color: "#ec4899",
        sections: [
          { type: "heading", content: "Ваша реферальная ссылка" },
          { type: "text", content: "В разделе «Рефералы» вы найдёте персональную ссылку. Когда человек регистрируется по вашей ссылке и начинает работать — вы получаете бонусы с его сделок." },
          { type: "heading", content: "Где размещать ссылку" },
          { type: "list", content: "", items: [
            "В социальных сетях (ВКонтакте, Telegram, Одноклассники)",
            "В личных сообщениях знакомым",
            "В описании профиля или канала",
            "В подписи email",
          ]},
          { type: "heading", content: "Статистика" },
          { type: "text", content: "В кабинете вы видите количество кликов по ссылке, количество регистраций и лидерборд лучших партнёров." },
        ],
      },
      {
        id: "p4",
        title: "Финансы и выплаты",
        description: "Как начисляются и выплачиваются вознаграждения",
        icon: "book",
        color: "#f59e0b",
        sections: [
          { type: "heading", content: "Система вознаграждений" },
          { type: "text", content: "Вы получаете вознаграждение за каждого доверителя, который заключил договор на процедуру банкротства. Размер вознаграждения зависит от вашего уровня (Базовый, Серебряный, Золотой)." },
          { type: "heading", content: "Как происходят выплаты" },
          { type: "list", content: "", items: [
            "Начисление появляется в разделе «Финансы» автоматически",
            "Статус «Ожидается» — начисление подтверждено",
            "Статус «Обработка» — выплата в процессе",
            "Статус «Выплачено» — деньги отправлены",
          ]},
          { type: "heading", content: "Уровни партнёра" },
          { type: "text", content: "Базовый — стартовый уровень. Серебряный — от 5 успешных сделок. Золотой — от 15 успешных сделок. Чем выше уровень, тем больше процент вознаграждения." },
        ],
      },
    ],
  },
  {
    id: "clients",
    title: "Привлечение клиентов",
    description: "Как находить и привлекать больше доверителей",
    icon: "users",
    color: "#3b82f6",
    modules: [
      {
        id: "c1",
        title: "Кто ваш клиент",
        description: "Портрет потенциального доверителя",
        icon: "users",
        color: "#3b82f6",
        sections: [
          { type: "heading", content: "Портрет клиента" },
          { type: "text", content: "Ваш потенциальный клиент — это человек с долгами, который не может их выплачивать. Чаще всего это:" },
          { type: "list", content: "", items: [
            "Люди с несколькими кредитами и микрозаймами",
            "Те, кому звонят коллекторы",
            "Люди с просрочками более 3 месяцев",
            "Те, у кого арестованы счета или имущество",
            "Пенсионеры с непосильными кредитами",
          ]},
          { type: "heading", content: "Сумма долга" },
          { type: "text", content: "Процедура банкротства подходит при долге от 300 000 ₽. Если долг меньше — можно попробовать внесудебное банкротство через МФЦ (бесплатно)." },
          { type: "heading", content: "Где искать" },
          { type: "list", content: "", items: [
            "Среди знакомых и друзей — спрашивайте аккуратно",
            "В социальных сетях — комментарии к постам про долги",
            "В местных городских группах и чатах",
            "На форумах и в тематических сообществах",
            "Через рекомендации — один довольный клиент приведёт ещё",
          ]},
        ],
      },
      {
        id: "c2",
        title: "Как вести разговор",
        description: "Скрипты и приёмы для первого контакта",
        icon: "users",
        color: "#8b5cf6",
        sections: [
          { type: "heading", content: "Главные правила" },
          { type: "list", content: "", items: [
            "Не давите — предлагайте помощь, а не продавайте",
            "Слушайте больше, чем говорите",
            "Говорите простым языком, без юридических терминов",
            "Не обещайте 100% результат — это нечестно",
            "Предложите бесплатную консультацию — это снимает барьер",
          ]},
          { type: "heading", content: "Пример диалога" },
          { type: "text", content: "«Привет! Слышал, ты упоминал проблемы с кредитами. Я работаю с юристами, которые помогают людям законно списать долги через процедуру банкротства. Это бесплатная консультация — просто посмотреть, какие варианты есть. Хочешь, скину ссылку?»" },
          { type: "heading", content: "Частые возражения" },
          { type: "text", content: "«Банкротство — это стыдно» → «Это законное право, которым воспользовались уже 350 000+ россиян. После процедуры жизнь начинается с чистого листа.»" },
          { type: "text", content: "«Мне заберут квартиру» → «Единственное жильё не забирают. Юрист на консультации расскажет все детали.»" },
          { type: "text", content: "«Это дорого» → «Стоимость процедуры значительно меньше суммы долгов. А первая консультация — бесплатная.»" },
        ],
      },
      {
        id: "c3",
        title: "Продвижение в соцсетях",
        description: "Как использовать соцсети для привлечения клиентов",
        icon: "users",
        color: "#f97316",
        sections: [
          { type: "heading", content: "Стратегия публикаций" },
          { type: "text", content: "Публикуйте 2-3 поста в неделю. Чередуйте форматы: информационные посты, истории успеха, вопросы к аудитории. Готовые тексты есть в разделе «Материалы»." },
          { type: "heading", content: "Лучшие площадки" },
          { type: "list", content: "", items: [
            "ВКонтакте — основная площадка, городские группы",
            "Telegram — каналы и чаты, быстрый формат",
            "Одноклассники — аудитория 35+, хорошо для банкротства",
            "Instagram — сторис и reels с короткими советами",
          ]},
          { type: "heading", content: "Что НЕ делать" },
          { type: "list", content: "", items: [
            "Не спамьте — один пост лучше десяти одинаковых",
            "Не пишите КАПСОМ и не используйте «СРОЧНО!!!»",
            "Не обещайте 100% списание всех долгов",
            "Не рассылайте одинаковые сообщения десяткам людей",
          ]},
          { type: "heading", content: "Совет" },
          { type: "text", content: "Самый эффективный метод — личные рекомендации. Один довольный клиент расскажет друзьям, и к вам придут новые люди сами." },
        ],
      },
    ],
  },
];

export default function LearningScreen() {
  const { colors } = useTheme();
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedModule, setSelectedModule] = useState<LocalModule | null>(null);

  // Module content view
  if (selectedModule) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <Stack.Screen
          options={{
            title: selectedModule.title,
            headerLeft: () => (
              <Pressable onPress={() => setSelectedModule(null)} hitSlop={12} style={{ marginRight: 8 }}>
                <ArrowLeft size={22} color={colors.foreground} />
              </Pressable>
            ),
          }}
        />
        <ScrollView contentContainerStyle={styles.contentContainer} showsVerticalScrollIndicator={false}>
          {selectedModule.sections.map((section, idx) => {
            if (section.type === "heading") {
              return <Text key={idx} style={[styles.sectionHeading, { color: colors.foreground }]}>{section.content}</Text>;
            }
            if (section.type === "list" && section.items) {
              return (
                <View key={idx} style={styles.listSection}>
                  {section.items.map((item, i) => (
                    <View key={i} style={styles.listItem}>
                      <View style={[styles.bullet, { backgroundColor: colors.primary }]} />
                      <Text style={[styles.listText, { color: colors.foreground }]}>{item}</Text>
                    </View>
                  ))}
                </View>
              );
            }
            return <Text key={idx} style={[styles.sectionText, { color: colors.foreground }]}>{section.content}</Text>;
          })}
          <View style={{ height: 40 }} />
        </ScrollView>
      </View>
    );
  }

  // Category modules list
  const category = MODULES.find((c) => c.id === selectedCategory);
  if (category) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <Stack.Screen
          options={{
            title: category.title,
            headerLeft: () => (
              <Pressable onPress={() => setSelectedCategory(null)} hitSlop={12} style={{ marginRight: 8 }}>
                <ArrowLeft size={22} color={colors.foreground} />
              </Pressable>
            ),
          }}
        />
        <FlatList
          data={category.modules}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => (
            <Pressable
              style={({ pressed }) => [styles.moduleCard, { backgroundColor: colors.card, borderColor: colors.border, opacity: pressed ? 0.7 : 1 }]}
              onPress={() => setSelectedModule(item)}
            >
              <View style={[styles.moduleIcon, { backgroundColor: item.color + "15" }]}>
                <BookOpen size={18} color={item.color} />
              </View>
              <View style={styles.moduleInfo}>
                <Text style={[styles.moduleTitle, { color: colors.foreground }]}>{item.title}</Text>
                <Text style={[styles.moduleDesc, { color: colors.mutedForeground }]} numberOfLines={2}>{item.description}</Text>
              </View>
              <ChevronRight size={18} color={colors.mutedForeground} />
            </Pressable>
          )}
        />
      </View>
    );
  }

  // Main categories list
  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Stack.Screen options={{ title: "Обучение" }} />
      <FlatList
        data={MODULES}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        renderItem={({ item }) => {
          const IconComp = item.icon === "users" ? Users : BookOpen;
          return (
            <Pressable
              style={({ pressed }) => [styles.categoryCard, { backgroundColor: colors.card, borderColor: colors.border, opacity: pressed ? 0.7 : 1 }]}
              onPress={() => setSelectedCategory(item.id)}
            >
              <View style={[styles.categoryIcon, { backgroundColor: item.color + "15" }]}>
                <IconComp size={24} color={item.color} />
              </View>
              <View style={styles.categoryInfo}>
                <Text style={[styles.categoryTitle, { color: colors.foreground }]}>{item.title}</Text>
                <Text style={[styles.categoryDesc, { color: colors.mutedForeground }]}>{item.description}</Text>
                <Text style={[styles.categoryCount, { color: colors.primary }]}>{item.modules.length} уроков</Text>
              </View>
              <ChevronRight size={20} color={colors.mutedForeground} />
            </Pressable>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  listContent: { padding: 16, gap: 10 },
  categoryCard: { flexDirection: "row", alignItems: "center", borderRadius: 16, padding: 18, borderWidth: 1, gap: 14 },
  categoryIcon: { width: 52, height: 52, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  categoryInfo: { flex: 1 },
  categoryTitle: { fontSize: 17, fontWeight: "800" as const, marginBottom: 4 },
  categoryDesc: { fontSize: 13, lineHeight: 18, marginBottom: 4 },
  categoryCount: { fontSize: 12, fontWeight: "600" as const },
  moduleCard: { flexDirection: "row", alignItems: "center", borderRadius: 14, padding: 16, borderWidth: 1, gap: 12 },
  moduleIcon: { width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  moduleInfo: { flex: 1 },
  moduleTitle: { fontSize: 15, fontWeight: "700" as const, marginBottom: 3 },
  moduleDesc: { fontSize: 13, lineHeight: 18 },
  contentContainer: { padding: 20 },
  sectionHeading: { fontSize: 18, fontWeight: "800" as const, marginTop: 16, marginBottom: 8 },
  sectionText: { fontSize: 15, lineHeight: 22, marginBottom: 12 },
  listSection: { marginBottom: 12, gap: 8 },
  listItem: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  bullet: { width: 6, height: 6, borderRadius: 3, marginTop: 7 },
  listText: { fontSize: 15, lineHeight: 22, flex: 1 },
});
